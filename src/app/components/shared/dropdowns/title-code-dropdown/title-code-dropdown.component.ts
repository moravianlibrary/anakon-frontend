import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';
import { StructuredDropdownItem } from '../../../../models/structured-dropdown-group.model';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-title-code-dropdown',
  templateUrl: './title-code-dropdown.component.html',
  styleUrl: './title-code-dropdown.component.scss'
})
export class TitleCodeDropdownComponent implements OnInit, OnChanges, OnDestroy {
  @Input() id!: string;

  @Input() placeholder: string = '';
  @Input() itemPlaceholder: string = 'přidá zadaný kód';

  @Input() inputText: string = '';
  @Input() items: StructuredDropdownItem[] = [];

  @Input() title: string = '';
  @Input() code: string = '';

  @Input() showIconsLeft: boolean = false;
  @Input() showCodesRight: boolean = false;

  @Input() showSelectedItem: boolean = true;
  @Input() displayCode: boolean = false;

  @Input() deletePreviousInputValue: boolean = true;
  @Input() toggleDropdown: boolean = true;

  @Input() btnStyleClasses: string[] = [];
  @Input() listStyleClasses: string[] = [];

  @Input() showDefaultIcon: boolean = false;
  @Input() showInputIcon: boolean = false;
  @Input() showDeleteIcon: boolean = false;
  @Input() showRegexIcon: boolean = false;
  @Input() inputIcon: string = '';

  @Input() disabled: boolean = false;
  @Input() resetKey: any;

  @Input() useRegex = false;

  @Output() selectionChange = new EventEmitter<{
    groupCode: string;
    itemCode?: string;
  }>();

  @Output() selectionChangeTitle = new EventEmitter<{
    groupTitle: string;
    itemTitle?: string;
  }>();

  @Output() clearSelection = new EventEmitter<void>();
  @Output() useRegexChange = new EventEmitter<boolean>();

  @ViewChild('inputField') inputField!: ElementRef<HTMLInputElement>;
  @ViewChildren('itemRef') itemElements!: QueryList<ElementRef<HTMLElement>>;

  isOpen = false;

  filteredItems: StructuredDropdownItem[] = [];

  activeIndex: number = -1;

  private previousSelectedText: string = '';
  private subscription!: Subscription;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.subscription = this.dropdownService
      .registerDropdown(this.id)
      .subscribe((state) => {
        this.isOpen = state;
        if (this.isOpen) {
          this.filterItems();
          setTimeout(() => {
            this.inputField?.nativeElement.focus();
          }, 0);
        }
      });

    this.filteredItems = this.items ?? [];
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['resetKey']) {
      this.clearInternalSelection();
    }

    if (changes['items']) {
      if (!this.inputText) {
        this.filteredItems = this.items ?? [];
      } else {
        this.filterItems();
      }
      this.resetActiveIndex();
    }
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  onToggleDropdown(event: Event): void {
    event.stopPropagation();

    if (this.disabled) return;

    if (!this.isOpen) {
      if (this.deletePreviousInputValue) {
        this.previousSelectedText = this.inputText;
        this.inputText = '';
      } else {
        if (!this.inputText && (this.title || this.code)) {
          const raw = this.displayCode && this.code ? this.code : this.title;

          const t = this.translate.instant(raw || '');
          this.inputText = t && t !== raw ? t : (raw || '');
        }
      }

      this.filteredItems = this.items ?? [];
      this.resetActiveIndex();

      this.dropdownService.openDropdown(this.id);
      setTimeout(() => {
        this.inputField?.nativeElement.focus();
      }, 0);
    } else {
      if (this.toggleDropdown) {
        this.closeDropdown(true);
      }
    }
  }


  onClearSelection(event: MouseEvent): void {
    event.stopPropagation();
    this.inputText = '';
    this.clearSelection.emit();
  }

  closeDropdown(clearInput = false): void {
    this.dropdownService.closeDropdown(this.id);

    if (clearInput) {
      this.inputText = this.previousSelectedText;
    }

    this.previousSelectedText = '';
    this.filteredItems = this.items ?? [];
    this.resetActiveIndex();
    this.inputField?.nativeElement.blur();
  }

  onToggleUseRegex(): void {
    this.useRegex = !this.useRegex;
    this.useRegexChange.emit(this.useRegex);
  }

  filterItems(): void {
    if (!this.inputText) {
      this.filteredItems = this.items ?? [];
      this.resetActiveIndex();
      return;
    }

    const search = this.inputText.toLowerCase();

    this.filteredItems = (this.items ?? []).filter(item => {
      const values: string[] = [];

      if (item.title) {
        values.push(this.getSearchableLabel(item.title, item.translate));
      }

      if (this.showCodesRight && item.code) {
        values.push(item.code.toLowerCase());
      }

      return values.some(v => v.includes(search));
    });

    this.resetActiveIndex();
  }

  onSelectItem(item: StructuredDropdownItem, event: Event): void {
    event.stopPropagation();
    this.emitSelection('', item.code || '', '', item.title || '');

    if (this.showSelectedItem) {
      this.inputText = '';
    }

    this.closeDropdown();
  }

  private emitSelection(
    groupCode: string,
    itemCode: string,
    groupTitle: string,
    itemTitle: string
  ): void {
    this.selectionChange.emit({
      groupCode: groupCode || '',
      itemCode: itemCode || ''
    });

    this.selectionChangeTitle.emit({
      groupTitle: groupTitle || '',
      itemTitle: itemTitle || ''
    });
  }

  private selectActiveOrCustom(event: Event): void {
    if (this.activeIndex === -1 && this.inputText.trim() !== '') {
      const custom = this.inputText.trim();
      this.emitSelection('', custom, '', custom);
      this.closeDropdown();
      return;
    }

    if (this.activeIndex >= 0 && this.activeIndex < this.filteredItems.length) {
      const item = this.filteredItems[this.activeIndex];
      this.onSelectItem(item, event);
    }
  }

  private getSearchableLabel(raw: string | undefined, translateFlag?: boolean): string {
    if (!raw) return '';

    if (translateFlag) {
      const t = this.translate.instant(raw);
      if (t && t !== raw) {
        return t.toLowerCase();
      }
    }

    return raw.toLowerCase();
  }

  private resetActiveIndex(): void {
    this.activeIndex = -1;
  }

  private moveDown(): void {
    if (!this.filteredItems.length) return;

    if (this.activeIndex < this.filteredItems.length - 1) {
      this.activeIndex++;
    } else {
      this.activeIndex = 0;
    }

    this.scrollToActiveItem();
  }

  private moveUp(): void {
    if (!this.filteredItems.length) return;

    if (this.activeIndex > 0) {
      this.activeIndex--;
    } else {
      this.activeIndex = -1;
    }

    this.scrollToActiveItem();
  }

  private scrollToActiveItem(): void {
    if (this.activeIndex === -1) return;

    const items = this.itemElements?.toArray() ?? [];
    const activeEl = items[this.activeIndex]?.nativeElement;
    activeEl?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest'
    });
  }

  private clearInternalSelection(): void {
    this.inputText = '';
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target) && this.isOpen) {
      this.closeDropdown(true);
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (!this.isOpen) return;

    if (event.key === 'ArrowDown') {
      this.moveDown();
      event.preventDefault();
    } else if (event.key === 'ArrowUp') {
      this.moveUp();
      event.preventDefault();
    } else if (event.key === 'Enter') {
      this.selectActiveOrCustom(event);
      event.preventDefault();
    }
  }
}
