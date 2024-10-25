import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { MARCSearchDataField, MARCSearchSubfield } from '../../../../models/marc-search.model';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';

@Component({
  selector: 'app-structured-dropdown',
  templateUrl: './structured-dropdown.component.html',
  styleUrl: './structured-dropdown.component.scss'
})
export class StructuredDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() preTitle: string = '';
  @Input() title: string = '';
  @Input() items: MARCSearchDataField[] = [];
  @Input() changeTitle: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string;
  @Input() titleFieldClickable: boolean = false;
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('inputField') inputField: ElementRef;
  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  isOpen: boolean = false;
  filteredItems: MARCSearchDataField[] = [];
  searchText: string = '';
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
    event.stopPropagation();

    if (!this.isOpen) {
      this.dropdownService.openDropdown(this.id);

      setTimeout(() => {
        this.inputField?.nativeElement.focus();
      }, 0);
    } else {
      this.dropdownService.closeDropdown(this.id);
    }
  }


  filterItems() {
    this.filteredItems = this.items
      .map((field: MARCSearchDataField) => {
        if (field.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
          field.code.toLowerCase().includes(this.searchText.toLowerCase())) {
          return field;
        }

        const filteredSubfields = field.subfields.filter(subfield =>
          subfield.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
          subfield.code.toLowerCase().includes(this.searchText.toLowerCase()
          )
        );

        if (filteredSubfields.length > 0) {
          return {
            ...field,
            subfields: filteredSubfields
          };
        }

        return null;
      })
      .filter(field => field !== null) as MARCSearchDataField[];
  }



  selectItem(item: any, event: Event) {
    event.stopPropagation();

    if (!this.titleFieldClickable) {
      return;
    }
    this.selectionChange.emit({ item });

    if (this.changeTitle) {
      this.preTitle = item.name;
      this.title = '';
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

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
