import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';

@Component({
  selector: 'app-add-field-dropdown',
  templateUrl: './add-field-dropdown.component.html',
  styleUrl: './add-field-dropdown.component.scss'
})
export class AddFieldDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() icon: string = '';
  @Input() showIcon: boolean = false;
  @Input() items: string[] = [];
  @Input() openOnHover: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string;
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  isOpen: boolean = false;
  isHovered: boolean = false;
  private subscription!: Subscription;
  activeIndex: number = 0;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
    });
  }

  onSelectItem(item: any, event: Event) {
    event.stopPropagation();

    this.selectionChange.emit(item);
    setTimeout(() => {
      this.dropdownService.closeDropdown(this.id);
      this.activeIndex = 0;
    }, 0);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);

    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.dropdown')) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  @HostListener('mouseenter', ['$event'])
  onMouseEnter(event: Event) {
    if (this.openOnHover) {
      this.dropdownService.openDropdown(this.id);
      this.isHovered = true;

      (event.target as HTMLElement).blur();

      setTimeout(() => {
        const dropdownItems = this.elementRef.nativeElement.querySelectorAll('.item');
        if (dropdownItems.length > 0) {
          this.activeIndex = 0;
        }
      }, 0);
    }
  }

  @HostListener('mouseleave', ['$event'])
  onMouseLeave(event: Event) {
    if (this.openOnHover) {
      this.isHovered = false;
      setTimeout(() => {
        if (!this.isHovered) {
          this.dropdownService.closeDropdown(this.id);
        }
      }, 0);
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isOpen) {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'ArrowDown') {
        this.moveDown();
        event.preventDefault();
      } else if (event.key === 'ArrowUp') {
        this.moveUp();
        event.preventDefault();
      } else if (event.key === 'Enter' && this.activeIndex > -1) {
        this.onSelectItem(this.items[this.activeIndex], event);
      }
    }
  }

  private moveDown() {
    if (this.activeIndex < this.items.length - 1) {
      this.activeIndex++;
    } else {
      this.activeIndex = 0;
    }
  }

  private moveUp() {
    if (this.activeIndex > 0) {
      this.activeIndex--;
    } else {
      this.activeIndex = this.items.length - 1;
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
