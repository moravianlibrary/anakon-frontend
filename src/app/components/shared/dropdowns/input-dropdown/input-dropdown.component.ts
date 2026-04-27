import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { DropdownService } from '../../../../services/dropdown.service';
import { Subscription } from 'rxjs';
import { ConnectionPositionPair } from '@angular/cdk/overlay';
import { MarcSearchService } from '../../../../services/marc-search.service';

@Component({
  selector: 'app-input-dropdown',
  templateUrl: './input-dropdown.component.html',
  styleUrls: ['./input-dropdown.component.scss']
})
export class InputDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() inputTerm: string = '';
  @Input() showSelectedItem: boolean = false;
  @Input() icon: string = '';
  @Input() showIcon: boolean = false;
  @Input() items: any[] = [];
  @Input() displayWith?: (item: any) => string;
  @Input() selectedItem: any = null;

  @Input() disabled: boolean = false;
  @Input() loading: boolean = false;
  @Input() isComparisonDropdown: boolean = false;
  @Input() showDefaultIcon: boolean = false;
  @Input() changeTitle: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() alignTop: boolean = false;
  @Input() formatNumbers: boolean = false;
  @Input() btnStyleClasses: string[] = [];
  @Input() inputStyleClasses: string[] = [];
  @Input() listStyleClasses: string[] = [];
  @Input() sizeClass: string = '';
  @Input() placeholder: string = '';
  @Input() enableFilter: boolean = true;

  @Input() isKeyboardEnabled: boolean = false;

  @Output() inputTermChange = new EventEmitter<string>();
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('inputField') inputField!: ElementRef;

  private subscription!: Subscription;

  isOpen: boolean = false;
  activeIndex: number = -1;
  filterTerm: string = '';
  private prevInputTerm: string = '';

  isKeyboardVisible = false;
  keyboardPositions: ConnectionPositionPair[] = [
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -4
    }
  ];

  constructor(private elementRef: ElementRef,
    public marcSearchService: MarcSearchService,
    private dropdownService: DropdownService) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
      if (state) {
        setTimeout(() => {
          this.inputField?.nativeElement?.focus();
          this.activeIndex = -1;
        }, 0);
      }
    });
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  onFocusInput(): void {
    this.isKeyboardVisible = true;
  }

  onBlurInput(): void {
    setTimeout(() => {
      this.isKeyboardVisible = false;
    }, 200);
  }

  onInsertChar(char: string): void {
    const el = this.inputField?.nativeElement;
    if (!el) return;

    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const currentText = this.filterTerm || '';

    this.filterTerm = currentText.substring(0, start) + char + currentText.substring(end);

    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + 1, start + 1);
    }, 0);
  }

  labelOf(item: any): string {
    try {
      if (this.displayWith) {
        const v = this.displayWith(item);
        return (v ?? '').toString();
      }
      return (item ?? '').toString();
    } catch {
      return '';
    }
  }

  private norm(s: string): string {
    return (s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  get filteredItems(): any[] {
    const list = this.items || [];
    if (!this.enableFilter) return list;

    const term = this.norm(this.filterTerm || '');
    if (!term) return list;

    return list.filter(i => this.norm(this.labelOf(i)).includes(term));
  }


  onToggleDropdown(event: Event) {
    event.stopPropagation();
    if (this.disabled) return;

    if (!this.isOpen) {
      this.prevInputTerm = this.inputTerm;
      this.filterTerm = '';
      this.dropdownService.openDropdown(this.id);
      this.activeIndex = -1;

      setTimeout(() => {
        this.inputField?.nativeElement?.focus();
        this.activeIndex = -1;
      }, 0);
    } else {
      this.dropdownService.closeDropdown(this.id);
      if (!this.changeTitle) this.inputTerm = this.prevInputTerm;
      this.filterTerm = '';
    }
  }

  onSelectItem(item: any, event: Event) {
    event.stopPropagation();

    this.selectedItem = item;
    this.selectionChange.emit(item);

    if (this.changeTitle) {
      this.inputTerm = this.labelOf(item);
      this.inputTermChange.emit(this.inputTerm);
    }

    this.dropdownService.closeDropdown(this.id);
    this.filterTerm = '';
  }



  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);

    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.dropdown')) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  private moveDown() {
    const items = this.getActiveItems();
    if (this.activeIndex < items.length - 1) {
      this.activeIndex++;
    } else {
      this.activeIndex = 0;
    }
    this.scrollToActiveItem();

  }

  private moveUp() {
    const items = this.getActiveItems();
    if (this.activeIndex >= 0) {
      this.activeIndex--;
    }
    this.scrollToActiveItem();
  }

  private getActiveItems() {
    return this.filteredItems;
  }

  get closedLabel(): string {
    if (this.changeTitle && (this.inputTerm || '').trim().length > 0) return this.inputTerm;
    if (this.selectedItem != null) return this.labelOf(this.selectedItem);
    return '';
  }


  private scrollToActiveItem() {
    if (this.activeIndex === -1) return;

    const dropdownItems = this.elementRef.nativeElement.querySelectorAll('.item');
    const activeEl = dropdownItems[this.activeIndex];

    if (activeEl) {
      activeEl.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }


  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isOpen) {
      const items = this.getActiveItems();

      if (event.key === 'ArrowDown') {
        this.moveDown();
      } else if (event.key === 'ArrowUp') {
        this.moveUp();
      } else if (event.key === 'Enter') {
        if (this.activeIndex > -1 && items[this.activeIndex] !== undefined) {
          this.onSelectItem(items[this.activeIndex], event);
        } else {
          this.onSelectItem(this.filterTerm, event);
        }
        event.preventDefault();
      }
    }
  }


}
