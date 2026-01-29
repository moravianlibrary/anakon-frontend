import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';

@Component({
  selector: 'app-dropdown',
  templateUrl: './dropdown.component.html',
  styleUrl: './dropdown.component.scss'
})
export class DropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() title: string = '';
  @Input() placeholder: string = '';
  @Input() selectedItem: any = null;
  @Input() showSelectedItem: boolean = false;
  @Input() icon: string = '';
  @Input() showIcon: boolean = false;
  @Input() items: any[] = [];
  @Input() itemsAreEmptyMessage: string = 'dropdown.empty';
  @Input() displayWith?: (item: any) => string;

  @Input() loading: boolean = false;
  @Input() disabled: boolean = false;
  @Input() noHover: boolean = false;

  @Input() showDefaultIcon: boolean = false;
  @Input() showDeleteIcon: boolean = false;
  @Input() changeTitle: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() alignTop: boolean = false;
  @Input() formatNumbers: boolean = false;
  @Input() btnStyleClasses: string[];
  @Input() listStyleClasses: string[];
  @Input() sizeClass: string;
  @Output() selectionChange = new EventEmitter<any>();
  @Output() clearSelection = new EventEmitter<void>();

  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  isOpen: boolean = false;
  private subscription!: Subscription;
  activeIndex: number = -1;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
    });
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
    } else {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  onSelectItem(item: any, event: Event) {
    event.stopPropagation();
    this.selectedItem = item;
    this.selectionChange.emit(item);
    if (this.changeTitle) {
      this.title = this.labelOf(item);
    }
    this.dropdownService.closeDropdown(this.id);
  }


  onClearSelection(event: MouseEvent) {
    event.stopPropagation();
    this.title = '';
    this.clearSelection.emit();
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);

    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.dropdown')) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isOpen) {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'ArrowDown') {
        this.moveDown();
      } else if (event.key === 'ArrowUp') {
        this.moveUp();
      } else if (event.key === 'Enter' && this.activeIndex > -1) {
        const items = this.getActiveItems();
        this.onSelectItem(items[this.activeIndex], event);
      }
    }
  }

  private moveDown() {
    const items = this.getActiveItems();
    if (this.activeIndex < items.length - 1) {
      this.activeIndex++;
    } else {
      this.activeIndex = 0;
    }
  }

  private moveUp() {
    const items = this.getActiveItems();
    if (this.activeIndex > 0) {
      this.activeIndex--;
    } else {
      this.activeIndex = items.length - 1;
    }
  }


  private getActiveItems() {
    return this.items;
  }


  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
