import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { MARCSearchControlField, MARCSearchDataField, MARCSearchSubfield } from '../../../../models/marc-search.model';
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
  @Input() showDropdownDataInput: boolean = false;
  @Input() showDropdownControlInput: boolean = false;
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('inputField') inputField: ElementRef;
  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  isOpen: boolean = false;
  filteredItems: MARCSearchDataField[] = [];
  searchText: string = '';
  private subscription!: Subscription;

  dataFieldInput: string = '';
  dataSubfieldInput: string = '';
  controlFieldInput: string = '';
  controlIndexFromInput: string = '';
  controlIndexToInput: string = '';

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
      this.closeThisDropdown();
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
    this.closeThisDropdown();
  }

  selectSubfield(item: MARCSearchDataField, subfield: MARCSearchSubfield, event: Event) {
    event.stopPropagation();

    this.selectionChange.emit({ item, subfield });

    if (this.changeTitle) {
      this.preTitle = item.name;
      this.title = subfield.name;
    }
    this.closeThisDropdown();
  }

  onAddDataClicked(event: Event) {
    event.stopPropagation();
    const item = new MARCSearchDataField(this.dataFieldInput, '', []);
    const subfield = new MARCSearchSubfield(this.dataSubfieldInput, '');
    this.selectionChange.emit({ item, subfield });

    this.closeThisDropdown();
  }

  onAddControlClicked(event: Event) {
    event.stopPropagation();

    const item = new MARCSearchControlField(this.controlFieldInput, '');
    const subfield = new MARCSearchSubfield(this.controlIndexFromInput + '-' + this.controlIndexToInput, '');
    this.selectionChange.emit({ item, subfield });

    this.closeThisDropdown();
  }

  closeThisDropdown() {
    this.dropdownService.closeDropdown(this.id);
    this.searchText = '';
    this.dataFieldInput = '';
    this.dataSubfieldInput = '';
    this.controlFieldInput = '';
    this.controlIndexFromInput = '';
    this.controlIndexToInput = '';
    this.filteredItems = this.items;
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);

    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.dropdown')) {
      this.closeThisDropdown();
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
