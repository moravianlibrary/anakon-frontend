import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { MARCSearchSubfield } from '../../../../models/marc-search.model';
import { BehaviorSubject, Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';

@Component({
  selector: 'app-kramerius-dropdown',
  templateUrl: './kramerius-dropdown.component.html',
  styleUrl: './kramerius-dropdown.component.scss'
})
export class KrameriusDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() title: string = '';
  @Input() items: string[] = [];
  @Input() changeTitle: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string;
  @Input() showGreyTitle: boolean = false;
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('input') input: ElementRef;
  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  @ViewChildren('item') item!: QueryList<ElementRef>;

  isOpen: boolean = false;
  filteredItems: string[] = [];
  searchText: string = '';
  private subscription!: Subscription;
  activeIndex: number = -1;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
      if (this.isOpen) {
        this.searchText = '';
        this.filterItems();
        this.resetActiveIndexes();
        setTimeout(() => {
          this.input?.nativeElement.focus();
        }, 0);

      }
    });
    this.filteredItems = this.items.sort((a, b) => a.localeCompare(b, 'cs', { sensitivity: 'base' }));
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['items']) {
      this.filteredItems = this.items.sort((a, b) => a.localeCompare(b, 'cs', { sensitivity: 'base' }));
    }
  }

  onToggleDropdown(event: Event) {
    event.stopPropagation();

    if (!this.isOpen) {
      this.dropdownService.openDropdown(this.id);
      setTimeout(() => {
        this.input?.nativeElement.focus();
      }, 0);
    } else {
      this.closeThisDropdown();
    }
  }


  filterItems() {
    this.filteredItems = this.items
      .map((item: string) => {

        if (item.toLowerCase().includes(this.searchText.toLowerCase())) {
          return item;
        }

        return null;
      })
      .filter(item => item !== null) as string[];

    this.filteredItems.sort((a, b) => a.localeCompare(b, 'cs', { sensitivity: 'base' }));

    this.setActiveIndex();
  }


  private setActiveIndex() {
    this.activeIndex = -1;
    const matchingItem = this.filteredItems.find(item => item === this.searchText);
    if (matchingItem) {
      this.activeIndex = this.filteredItems.indexOf(matchingItem);
    }
  }

  onSelectItem(item: any, event: Event) {
    event.stopPropagation();

    this.selectionChange.emit(item);
    if (this.changeTitle) {
      this.title = item;
    }
    this.closeThisDropdown();
  }


  onAddDataClicked(event: Event) {
    event.stopPropagation();
    this.selectionChange.emit(this.input);
    this.closeThisDropdown();
  }


  closeThisDropdown() {
    this.dropdownService.closeDropdown(this.id);
    this.searchText = '';
    this.filteredItems = this.items;
    this.resetActiveIndexes();
  }

  private resetActiveIndexes() {
    this.activeIndex = -1;
  }


  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);

    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.dropdown')) {
      this.closeThisDropdown();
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
        if (this.activeIndex === -1) {
          console.log('this.searchText', this.searchText);
          this.selectionChange.emit(this.searchText);


          this.closeThisDropdown();
        } else {
          const activeItem = this.filteredItems[this.activeIndex];
          console.log('activeItem', activeItem);
          this.onSelectItem(activeItem, event);
        }
      }
    }
  }


  private moveDown() {
    if (this.activeIndex < this.filteredItems.length - 1) {
      this.activeIndex++;
    } else {
      this.activeIndex = 0;
    }
  }

  private moveUp() {
    if (this.activeIndex > 0) {
      this.activeIndex--;
    } else {
      this.activeIndex = this.filterItems.length - 1;
    }
  }




  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
