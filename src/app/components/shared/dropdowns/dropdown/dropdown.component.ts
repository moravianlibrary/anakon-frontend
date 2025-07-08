import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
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
  @Input() icon: string = '';
  @Input() showIcon: boolean = false;
  @Input() items: string[] = [];
  @Input() positiveItems: string[] = [];
  @Input() negativeItems: string[] = [];
  @Input() isComparisonDropdown: boolean = false;
  @Input() showDefaultIcon: boolean = false;
  @Input() changeTitle: boolean = false;
  @Input() dualColumns: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() alignTop: boolean = false;
  @Input() formatNumbers: boolean = false;
  @Input() styleClass: string;
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  isOpen: boolean = false;
  private subscription!: Subscription;
  activeIndex: number = -1;
  activeColumn: 'positive' | 'negative' = 'positive';

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
      console.log(state);

    });
  }

  overwriteAll(text: string) {
    if (text === '_all') {
      return 'vše';
    }
    return text;
  }

  onToggleDropdown(event: Event) {
    event.stopPropagation();

    if (!this.isOpen) {
      this.dropdownService.openDropdown(this.id);
      this.activeIndex = -1;
      this.activeColumn = 'positive';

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
    this.dropdownService.closeDropdown(this.id);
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
      } else if (event.key === 'ArrowLeft' && this.dualColumns) {
        this.moveLeft();
      } else if (event.key === 'ArrowRight' && this.dualColumns) {
        this.moveRight();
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

  private moveLeft() {
    if (this.dualColumns && this.activeColumn === 'negative') {
      this.activeColumn = 'positive';
      this.activeIndex = Math.min(this.activeIndex, this.positiveItems.length - 1);
    }
  }

  private moveRight() {
    if (this.dualColumns && this.activeColumn === 'positive') {
      this.activeColumn = 'negative';
      this.activeIndex = Math.min(this.activeIndex, this.negativeItems.length - 1);
    }
  }

  private getActiveItems() {
    if (!this.dualColumns) {
      return this.items;
    }
    return this.dualColumns && this.activeColumn === 'negative'
      ? this.negativeItems
      : this.positiveItems;
  }


  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
