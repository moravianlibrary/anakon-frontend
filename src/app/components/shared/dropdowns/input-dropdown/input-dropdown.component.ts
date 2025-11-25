import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { DropdownService } from '../../../../services/dropdown.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-input-dropdown',
  templateUrl: './input-dropdown.component.html',
  styleUrls: ['./input-dropdown.component.scss']
})
export class InputDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() inputTerm: string = '';
  @Input() selectedItem: string = '';
  @Input() showSelectedItem: boolean = false;
  @Input() icon: string = '';
  @Input() showIcon: boolean = false;
  @Input() items: string[] = [];
  @Input() displayWith?: (item: any) => string;
  @Input() disabled: boolean = false;

  @Input() loading: boolean = false;
  @Input() isComparisonDropdown: boolean = false;
  @Input() showDefaultIcon: boolean = false;
  @Input() changeTitle: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() alignTop: boolean = false;
  @Input() formatNumbers: boolean = false;
  @Input() btnStyleClasses: string[] = [];
  @Input() listStyleClasses: string[] = [];
  @Input() sizeClass: string = '';
  @Input() placeholder: string = '';

  @Output() inputTermChange = new EventEmitter<string>();
  @Output() selectionChange = new EventEmitter<string>();

  @ViewChild('inputField') inputField!: ElementRef;

  private subscription!: Subscription;

  isOpen: boolean = false;
  activeIndex: number = -1;

  constructor(private elementRef: ElementRef,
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


  labelOf(item: any): string {
    if (this.displayWith) return this.displayWith(item);
    return item;
  }


  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  onChangeInputModel(value: string): void {
    this.inputTerm = value;
    this.inputTermChange.emit(value);
  }

  onToggleDropdown(event: Event) {
    event.stopPropagation();

    if (this.disabled) {
      return;
    }

    if (!this.isOpen) {
      this.dropdownService.openDropdown(this.id);
      this.activeIndex = -1;

      (event.target as HTMLElement).blur();

      setTimeout(() => {
        const dropdownItems = this.elementRef.nativeElement.querySelectorAll('.item');
        if (dropdownItems.length > 0) {
          this.activeIndex = -1;
        }
      }, 0);
      setTimeout(() => {
        this.inputField?.nativeElement.focus();
      }, 0);
    } else {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  onSelectItem(item: any, event: Event) {
    event.stopPropagation();

    this.selectedItem = item;

    if (this.changeTitle) {
      this.inputTerm = item;
      this.inputTermChange.emit(this.inputTerm);
    }

    this.selectionChange.emit(item);
    this.dropdownService.closeDropdown(this.id);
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
    return this.items;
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
      if (event.key === 'ArrowDown') {
        this.moveDown();
      } else if (event.key === 'ArrowUp') {
        this.moveUp();
      } else if (event.key === 'Enter') {
        if (this.activeIndex > -1) {
          this.onSelectItem(this.items[this.activeIndex], event);
          event.preventDefault();
        }
        else {
          this.onSelectItem(this.inputTerm, event);
          event.preventDefault();
        }

      }
    }
  }
}
