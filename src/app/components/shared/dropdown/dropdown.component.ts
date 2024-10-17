import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../services/dropdown.service';
import { MARCSearchDataField, MARCSearchSubfield } from '../../../models/marc-search.model';
import { MARCQuery } from '../../../models/marc-query.model';

@Component({
  selector: 'app-dropdown',
  templateUrl: './dropdown.component.html',
  styleUrl: './dropdown.component.scss'
})
export class DropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() preTitle: string = '';
  @Input() title: string = '';
  @Input() icon: string = '';
  @Input() showIcon: boolean = false;
  @Input() items: string[] | MARCSearchDataField[] | MARCQuery[] = [];
  @Input() positiveItems: string[] = [];
  @Input() negativeItems: string[] = [];
  @Input() isComparisonDropdown: boolean = false;
  @Input() isCompleterDropdown: boolean = false;
  @Input() isStructuredDropdown: boolean = false;
  @Input() isQueryDropdown: boolean = false;
  @Input() showDropdownIcon: boolean = false;
  @Input() activeDropdownValue: string = '';
  @Input() openOnHover: boolean = false;
  @Input() showDefaultIcon: boolean = false;
  @Input() changeTitle: boolean = false;
  @Input() dualColumns: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string;
  @Output() selectionChange = new EventEmitter<any>();
  @Output() buttonClicked = new EventEmitter<any>();

  @ViewChild('inputField') inputField: ElementRef;
  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  isOpen: boolean = false;
  filteredItems: any[] = [];
  searchText: string = '';
  isHovered: boolean = false;
  private subscription!: Subscription;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
      if (this.isOpen) {
        this.searchText = '';
        this.filterItems();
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
    if (this.openOnHover) {
      this.buttonClicked.emit();
      return;
    }

    event.stopPropagation();

    if (!this.isOpen) {
      this.dropdownService.openDropdown(this.id);

      if (this.isCompleterDropdown) {
        setTimeout(() => {
          this.inputField?.nativeElement.focus();
        }, 0);
      }
    } else {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  filterItems() {
    if (typeof this.items[0] === 'string') {
      this.filteredItems = (this.items as string[]).filter(item =>
        item.toLowerCase().includes(this.searchText.toLowerCase())
      );
    } else if (typeof this.items[0] === 'object' && 'subfields' in this.items[0]) {
      this.filteredItems = (this.items as MARCSearchDataField[]).map((field: MARCSearchDataField) => {
        if (field.name.toLowerCase().includes(this.searchText.toLowerCase())) {
          return field;
        }

        const filteredSubfields = field.subfields.filter(subfield =>
          subfield.name.toLowerCase().includes(this.searchText.toLowerCase())
        );

        if (filteredSubfields.length > 0) {
          return {
            ...field,
            subfields: filteredSubfields
          };
        }

        return null;
      }).filter(field => field !== null);
    }
  }

  selectItem(item: any, event: Event) {
    event.stopPropagation();
    if (this.isCompleterDropdown) {
      return;
    }
    this.selectionChange.emit(item);
    if (this.changeTitle) {
      this.title = item;
    }
    this.dropdownService.closeDropdown(this.id);
    this.searchText = '';
    this.filteredItems = this.items;
  }

  selectSubfield(item: MARCSearchDataField, subfield: MARCSearchSubfield, event: Event) {
    event.stopPropagation();

    this.selectionChange.emit({ item, subfield });

    if (this.changeTitle) {
      this.preTitle = item.name;
      this.title = subfield.name;
    }
    this.dropdownService.closeDropdown(this.id);
    this.searchText = '';
    this.filteredItems = this.items;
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
      this.isOpen = true;
      this.isHovered = true;
    }
  }

  @HostListener('mouseleave', ['$event'])
  onMouseLeave(event: Event) {
    if (this.openOnHover) {
      this.isHovered = false;
      setTimeout(() => {
        if (!this.isHovered) {
          this.isOpen = false;
        }
      }, 300); // Zpoždění pro případ, že se přesunete na menu
    }
  }

  // Přidáme naslouchání pro hover nad dropdownem
  @HostListener('document:mouseenter', ['$event'])
  onDropdownMouseEnter(event: Event) {
    const hoveredInside = this.elementRef.nativeElement.contains(event.target);
    if (hoveredInside) {
      this.isHovered = true;
    }
  }

  @HostListener('document:mouseleave', ['$event'])
  onDropdownMouseLeave(event: Event) {
    const leftInside = this.elementRef.nativeElement.contains(event.target);
    if (leftInside) {
      this.isHovered = false;
      setTimeout(() => {
        if (!this.isHovered) {
          this.isOpen = false;
        }
      }, 300);
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
