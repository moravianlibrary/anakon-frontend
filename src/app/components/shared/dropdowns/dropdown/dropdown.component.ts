import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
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
  @Input() btnStyleClasses: string[] = [];
  @Input() listStyleClasses: string[] = [];
  @Input() sizeClass: string = '';

  @Output() selectionChange = new EventEmitter<any>();
  @Output() clearSelection = new EventEmitter<void>();

  @ViewChild('dropdownBtn') dropdownBtn!: ElementRef;
  @ViewChild('trigger', { read: ElementRef }) triggerElement!: ElementRef;
  @ViewChild('menu') menuElement?: ElementRef;

  isOpen: boolean = false;
  private subscription!: Subscription;
  private scrollListenerFn: any;
  private justOpened: boolean = false;
  activeIndex: number = -1;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef) { }

  ngOnInit() {
    this.scrollListenerFn = this.onGlobalScroll.bind(this);

    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;

      if (this.isOpen) {
        this.justOpened = true;
        setTimeout(() => {
          this.calculateMenuPosition();
          window.addEventListener('scroll', this.scrollListenerFn, true);

          setTimeout(() => { this.justOpened = false; }, 50);
        }, 0);
      } else {
        window.removeEventListener('scroll', this.scrollListenerFn, true);
      }
    });
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    if (this.scrollListenerFn) {
      window.removeEventListener('scroll', this.scrollListenerFn, true);
    }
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

  calculateMenuPosition() {
    if (!this.triggerElement || !this.menuElement) return;

    const triggerRect = this.triggerElement.nativeElement.getBoundingClientRect();
    const menuEl = this.menuElement.nativeElement;

    const viewportHeight = window.innerHeight;
    const viewportWidth = document.documentElement.clientWidth;
    const offset = 4;
    const estimatedMenuHeight = 350;

    menuEl.style.top = 'auto';
    menuEl.style.bottom = 'auto';
    menuEl.style.left = 'auto';
    menuEl.style.right = 'auto';
    menuEl.style.minWidth = `${triggerRect.width}px`;

    if (this.alignRight) {
      const rightDistance = viewportWidth - triggerRect.right;
      menuEl.style.right = `${Math.max(rightDistance, 0)}px`;
    } else {
      menuEl.style.left = `${Math.max(triggerRect.left, 0)}px`;
    }

    const spaceBelow = viewportHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top;

    if (this.alignTop || (spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow)) {
      menuEl.style.bottom = `${viewportHeight - triggerRect.top + offset}px`;
    } else {
      menuEl.style.top = `${triggerRect.bottom + offset}px`;
    }
  }

  private onGlobalScroll(event: Event) {
    if (this.isOpen && !this.justOpened) {
      if (this.menuElement && this.menuElement.nativeElement.contains(event.target)) {
        return;
      }
      this.dropdownService.closeDropdown(this.id);
    }
  }

  @HostListener('window:resize')
  onResize() {
    if (this.isOpen) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    if (this.isOpen && !this.justOpened) {
      const clickedInsideTrigger = this.elementRef.nativeElement.contains(event.target);
      const clickedInsideMenu = this.menuElement?.nativeElement?.contains(event.target);

      if (!clickedInsideTrigger && !clickedInsideMenu && !(event.target as HTMLElement).closest('.dropdown')) {
        this.dropdownService.closeDropdown(this.id);
      }
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isOpen) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        event.stopPropagation();
        this.moveDown();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        this.moveUp();
      } else if (event.key === 'Enter' && this.activeIndex > -1) {
        event.preventDefault();
        event.stopPropagation();
        const items = this.getActiveItems();
        this.onSelectItem(items[this.activeIndex], event);
      } else if (event.key === 'Escape') {
        this.dropdownService.closeDropdown(this.id);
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
}