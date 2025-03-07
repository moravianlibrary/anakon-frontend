import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { MARCSearchSubfield } from '../../../../models/marc-search.model';
import { BehaviorSubject, Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';

@Component({
  selector: 'app-subfield-dropdown',
  templateUrl: './subfield-dropdown.component.html',
  styleUrl: './subfield-dropdown.component.scss'
})
export class SubfieldDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() title: string = '';
  @Input() changeTitle: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string;
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('inputField') inputField: ElementRef;
  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  @ViewChildren('subfieldItem') subfieldItems!: QueryList<ElementRef>;

  private itemsSubject = new BehaviorSubject<MARCSearchSubfield[]>([]);
  items$ = this.itemsSubject.asObservable();

  @Input()
  set items(value: MARCSearchSubfield[]) {
    if (!value) {
      value = [];
    }

    if (JSON.stringify(value) !== JSON.stringify(this.itemsSubject.value)) {
      this.itemsSubject.next(value);
    }
  }


  isOpen: boolean = false;
  filteredItems: MARCSearchSubfield[] = [];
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
          this.inputField?.nativeElement.focus();
        }, 0);

      }
    });
    this.filteredItems = this.items;
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['items']) {
      this.filteredItems = this.items;
    }
  }

  toggleDropdown(event: Event) {
    event.stopPropagation();

    if (!this.isOpen) {
      this.dropdownService.openDropdown(this.id);
      setTimeout(() => {
        this.inputField?.nativeElement.focus();
      }, 0);
    } else {
      this.closeThisDropdown();
    }
  }

  filterItems() {
    if (!this.items) {
      this.filteredItems = [];
      return;
    }


    this.filteredItems = this.items
      .map((subfield: MARCSearchSubfield) => {

        if (
          subfield.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
          subfield.code.toLowerCase().includes(this.searchText.toLowerCase())
        ) {
          return subfield;
        }

        return null;
      })
      .filter(subfield => subfield !== null) as MARCSearchSubfield[];

    this.setActiveIndex();
  }


  private setActiveIndex() {
    this.activeIndex = -1;

    const matchingField = this.filteredItems.find(field => field.code === this.searchText);
    if (matchingField) {
      this.activeIndex = this.filteredItems.indexOf(matchingField);
    }
  }


  selectSubfield(subfield: MARCSearchSubfield, event: Event) {
    event.stopPropagation();

    this.selectionChange.emit({ subfield });

    if (this.changeTitle) {
      this.title = subfield.name;
    }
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
          const subfield = new MARCSearchSubfield(this.searchText, '');
          this.selectionChange.emit({ subfield });
          this.closeThisDropdown();
        } else {
          this.selectActiveItem(event);
        }
      }
    }
  }

  private moveDown() {
    if (this.activeIndex < this.filterItems.length - 1) {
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

  private selectActiveItem(event: Event) {
    if (this.activeIndex >= 0) {
      const activeSubfield = this.filteredItems[this.activeIndex];
      this.selectSubfield(activeSubfield, event);
    }
  }

  private scrollToActiveItem() {
    if (this.activeIndex !== -1) {
      const activeSubfield = this.subfieldItems.toArray()[this.activeIndex];
      if (activeSubfield) {
        activeSubfield.nativeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }
    }
  }


  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
