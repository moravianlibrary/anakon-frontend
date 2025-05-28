import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';
@Component({
  selector: 'app-radio-dropdown',
  templateUrl: './radio-dropdown.component.html',
  styleUrl: './radio-dropdown.component.scss'
})
export class RadioDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() title: string = '';
  @Input() icon: string = '';
  @Input() showIcon: boolean = false;
  @Input() items: string[] = [];
  @Input() chosenItem: string = '';
  @Input() isComparisonDropdown: boolean = false;
  @Input() showDefaultIcon: boolean = false;
  @Input() changeTitle: boolean = false;
  @Input() dualColumns: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string;
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  isOpen: boolean = false;
  private subscription!: Subscription;
  activeIndex: number = -1;
  customItem: string = '';
  customItemChosen: boolean = false;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
    });
  }

  onToggleDropdown(event: Event) {
    event.stopPropagation();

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

    this.selectionChange.emit(item);
    if (this.changeTitle) {
      this.title = item;
    }
    this.customItemChosen = false;
  }

  onSelectCustomItem(event: Event) {
    event.stopPropagation();

    let item = this.customItem.trim();
    this.selectionChange.emit(item);
    if (this.changeTitle) {
      this.title = item;
    }
    this.customItemChosen = true;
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
      const target = event.target as HTMLElement;

      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      if (event.key === 'ArrowDown') {
        this.moveDown();
      } else if (event.key === 'ArrowUp') {
        this.moveUp();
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
