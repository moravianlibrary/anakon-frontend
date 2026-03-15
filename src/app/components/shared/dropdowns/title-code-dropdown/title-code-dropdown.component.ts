import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';
import { TranslateDropdownItem } from '../../../../models/structured-dropdown-group.model';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-title-code-dropdown',
  templateUrl: './title-code-dropdown.component.html',
  styleUrl: './title-code-dropdown.component.scss'
})
export class TitleCodeDropdownComponent implements OnInit, OnChanges, OnDestroy {
  @Input() id!: string;

  @Input() placeholder: string = '';
  @Input() itemPlaceholder: string = 'Enter přidá zadaný kód';

  @Input() inputText: string = '';
  @Input() items: TranslateDropdownItem[] = [];

  @Input() title: string = '';
  @Input() selectedLabel = '';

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

  @Input() translateSelected = false;
  @Input() translationPrefix = 'krameriusData.';

  @Output() selectionChange = new EventEmitter<{
    code: string;
    translate: boolean;
  }>();

  @Output() clearSelection = new EventEmitter<void>();
  @Output() useRegexChange = new EventEmitter<boolean>();

  @ViewChild('inputField') inputField!: ElementRef<HTMLInputElement>;
  @ViewChildren('itemRef') itemElements!: QueryList<ElementRef<HTMLElement>>;

  @ViewChild('trigger', { read: ElementRef }) triggerElement!: ElementRef;
  @ViewChild('menu') menuElement?: ElementRef;

  isOpen = false;

  filteredItems: TranslateDropdownItem[] = [];

  activeIndex: number = -1;

  private previousSelectedText: string = '';
  private subscription!: Subscription;
  private scrollListenerFn: any;
  private justOpened: boolean = false;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.scrollListenerFn = this.onGlobalScroll.bind(this);

    this.subscription = this.dropdownService
      .registerDropdown(this.id)
      .subscribe((state) => {
        this.isOpen = state;
        if (this.isOpen) {
          this.justOpened = true;
          this.filterItems();
          setTimeout(() => {
            this.calculateMenuPosition();
            window.addEventListener('scroll', this.scrollListenerFn, true);
            this.inputField?.nativeElement.focus();

            setTimeout(() => { this.justOpened = false; }, 50);
          }, 0);
        } else {
          window.removeEventListener('scroll', this.scrollListenerFn, true);
        }
      });

    this.filteredItems = [...(this.items ?? [])];
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['resetKey']) {
      this.clearInternalSelection();
    }

    if (changes['items']) {
      if (!this.inputText) {
        this.filteredItems = [...(this.items ?? [])];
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
    if (this.scrollListenerFn) {
      window.removeEventListener('scroll', this.scrollListenerFn, true);
    }
  }

  onToggleDropdown(event: Event): void {
    event.stopPropagation();
    event.preventDefault();

    if (this.disabled) return;

    if (!this.isOpen) {
      if (this.deletePreviousInputValue) {
        this.previousSelectedText = this.inputText;
        this.inputText = '';
      } else {
        if (!this.inputText && this.title) {
          const raw = this.title;
          const t = this.translate.instant(raw || '');
          this.inputText = t && t !== raw ? t : (raw || '');
        }
      }

      this.filteredItems = [...(this.items ?? [])];
      this.resetActiveIndex();

      this.dropdownService.openDropdown(this.id);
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
    this.filteredItems = [...(this.items ?? [])];
    this.resetActiveIndex();
    this.inputField?.nativeElement.blur();
  }

  calculateMenuPosition(): void {
    if (!this.triggerElement || !this.menuElement) return;

    const triggerRect = this.triggerElement.nativeElement.getBoundingClientRect();
    const menuEl = this.menuElement.nativeElement;

    const viewportHeight = window.innerHeight;
    const estimatedMenuHeight = 300;
    const offset = 4;

    menuEl.style.top = 'auto';
    menuEl.style.bottom = 'auto';
    menuEl.style.left = 'auto';
    menuEl.style.right = 'auto';

    menuEl.style.minWidth = `${Math.round(triggerRect.width)}px`;
    menuEl.style.left = `${Math.round(Math.max(triggerRect.left, 0))}px`;

    const spaceBelow = viewportHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top;

    if (spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow) {
      menuEl.style.bottom = `${Math.round(viewportHeight - triggerRect.top + offset)}px`;
    } else {
      menuEl.style.top = `${Math.round(triggerRect.bottom + offset)}px`;
    }
  }

  private onGlobalScroll(event: Event): void {
    if (this.isOpen && !this.justOpened) {
      if (this.menuElement && this.menuElement.nativeElement.contains(event.target)) {
        return;
      }
      this.dropdownService.closeDropdown(this.id);
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    if (this.isOpen) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event): void {
    if (this.isOpen && !this.justOpened) {
      const clickedTrigger = this.elementRef.nativeElement.contains(event.target);
      const clickedMenu = this.menuElement?.nativeElement?.contains(event.target);

      if (!clickedTrigger && !clickedMenu) {
        this.closeDropdown(true);
      }
    }
  }

  onToggleUseRegex(): void {
    this.useRegex = !this.useRegex;
    this.useRegexChange.emit(this.useRegex);
  }

  private norm(s: string): string {
    return (s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  filterItems(): void {
    if (!this.inputText) {
      this.filteredItems = [...(this.items ?? [])];
      this.resetActiveIndex();
      setTimeout(() => this.calculateMenuPosition(), 0);
      return;
    }

    const search = this.norm(this.inputText);

    this.filteredItems = (this.items ?? []).filter(item => {
      const values: string[] = [];

      if (item.translatedLabel) {
        values.push(item.translatedLabel.toLowerCase());
      }

      if (item.code) {
        values.push(this.norm(this.getSearchableLabel(item.code, item.translate)));
        values.push(this.norm(item.code.toLowerCase()));
      }

      return values.some(v => v.includes(search));
    });

    this.resetActiveIndex();
    setTimeout(() => this.calculateMenuPosition(), 0);
  }

  private getSearchableLabel(raw: string | undefined, translateFlag?: boolean): string {
    if (!raw) return '';

    if (translateFlag) {
      const key = `${this.translationPrefix}${raw}`;
      const t = this.translate.instant(key);
      if (t && t !== key) {
        return t.toLowerCase();
      }
    }

    return raw.toLowerCase();
  }

  onSelectItem(item: TranslateDropdownItem, event: Event): void {
    event.stopPropagation();

    this.selectionChange.emit({
      code: item.code || '',
      translate: Boolean(item.translate)
    });

    if (this.showSelectedItem) {
      this.inputText = '';
    }

    this.closeDropdown();
  }

  private selectActiveOrCustom(event: Event): void {
    if (this.activeIndex === -1 && this.inputText.trim() !== '') {
      const custom = this.inputText.trim();

      this.selectionChange.emit({
        code: custom,
        translate: false
      });

      this.closeDropdown();
      return;
    }

    if (this.activeIndex >= 0 && this.activeIndex < this.filteredItems.length) {
      const item = this.filteredItems[this.activeIndex];
      this.onSelectItem(item, event);
    }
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
    } else if (event.key === 'Escape') {
      this.closeDropdown(true);
      event.preventDefault();
    }
  }
}