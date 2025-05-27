import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { MARCSearchField, MARCSearchSubfield } from '../../../../models/marc-search.model';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';

@Component({
  selector: 'app-structured-dropdown',
  templateUrl: './structured-dropdown.component.html',
  styleUrl: './structured-dropdown.component.scss'
})
export class StructuredDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() greyTitle: string = '';
  @Input() blackTitle: string = '';
  @Input() items: MARCSearchField[] = [];
  @Input() changeTitle: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string;
  @Input() titleFieldClickable: boolean = false;
  @Input() showGreyTitle: boolean = false;
  @Input() showDropdownDataInput: boolean = false;
  @Input() showDropdownControlInput: boolean = false;
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('inputField') inputField: ElementRef;
  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  @ViewChildren('fieldItem') fieldItems!: QueryList<ElementRef>;
  @ViewChildren('subfieldItem') subfieldItems!: QueryList<ElementRef>;

  isOpen: boolean = false;
  filteredItems: MARCSearchField[] = [];
  searchText: string = '';
  private subscription!: Subscription;
  activeFieldIndex: number = -1;
  activeSubfieldIndex: number = -1;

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

  onToggleDropdown(event: Event) {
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
      .map((field: MARCSearchField) => {
        if (this.searchText.length >= 4) {
          const fieldCode = this.searchText.slice(0, 3);
          const subfieldCode = this.searchText.slice(3);

          if (field.code === fieldCode) {
            const filteredSubfields = field.subfields.filter(subfield =>
              subfield.code === subfieldCode
            );

            if (filteredSubfields.length > 0) {
              return {
                ...field,
                subfields: filteredSubfields,
              };
            }
          }
        }

        if (
          field.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
          field.code.toLowerCase().includes(this.searchText.toLowerCase())
        ) {
          return field;
        }

        const filteredSubfields = field.subfields.filter(subfield =>
          subfield.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
          subfield.code.toLowerCase().includes(this.searchText.toLowerCase())
        );

        if (filteredSubfields.length > 0) {
          return {
            ...field,
            subfields: filteredSubfields,
          };
        }

        return null;
      })
      .filter(field => field !== null) as MARCSearchField[];

    this.setActiveIndex();
  }


  private setActiveIndex() {
    this.activeFieldIndex = -1;
    this.activeSubfieldIndex = -1;

    if (this.searchText.length >= 4) {
      const fieldCode = this.searchText.slice(0, 3);
      const subfieldCode = this.searchText.slice(3);

      const matchingField = this.filteredItems.find(field => field.code === fieldCode);
      if (matchingField) {
        const matchingSubfieldIndex = matchingField.subfields.findIndex(subfield => subfield.code === subfieldCode);

        if (matchingSubfieldIndex !== -1) {
          this.activeFieldIndex = this.filteredItems.indexOf(matchingField);
          this.activeSubfieldIndex = matchingSubfieldIndex;
          return;
        }
      }
    }

    if (this.searchText.length === 3 && this.titleFieldClickable) {
      const matchingField = this.filteredItems.find(field => field.code === this.searchText);
      if (matchingField) {
        this.activeFieldIndex = this.filteredItems.indexOf(matchingField);
        this.activeSubfieldIndex = -1;
      }
    }
  }

  onSelectItem(item: any, event: Event) {
    event.stopPropagation();

    if (!this.titleFieldClickable) {
      return;
    }
    this.selectionChange.emit({ item });
    if (this.changeTitle) {
      if (this.showGreyTitle) {
        this.greyTitle = item.name;
        this.blackTitle = '';
      }
      else {
        this.blackTitle = item.name;
      }
    }
    this.closeThisDropdown();
  }

  onSelectSubfield(item: MARCSearchField, subfield: MARCSearchSubfield, event: Event) {
    event.stopPropagation();

    this.selectionChange.emit({ item, subfield });

    if (this.changeTitle) {
      if (this.showGreyTitle) {
        this.greyTitle = item.name;
        this.blackTitle = subfield.name;
      }
      else {
        this.blackTitle = item.name;
      }
      this.greyTitle = item.name;
    }
    this.closeThisDropdown();
  }

  onAddDataClicked(event: Event) {
    event.stopPropagation();
    const item = new MARCSearchField(this.dataFieldInput, '', []);
    const subfield = new MARCSearchSubfield(this.dataSubfieldInput, '');
    this.selectionChange.emit({ item, subfield });

    this.closeThisDropdown();
  }

  onAddControlClicked(event: Event) {
    event.stopPropagation();

    const item = new MARCSearchField(this.controlFieldInput, '', []);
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
    this.resetActiveIndexes();
  }

  private resetActiveIndexes() {
    this.activeFieldIndex = -1;
    this.activeSubfieldIndex = -1;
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
        if (this.activeFieldIndex === -1 && this.searchText.length >= 3) {
          const fieldCode = this.searchText.slice(0, 3);
          const subfieldCode = this.searchText.slice(3);
          const item = new MARCSearchField(fieldCode.toUpperCase(), '', []);
          const subfield = new MARCSearchSubfield(subfieldCode, '');
          this.selectionChange.emit({ item, subfield });
          this.closeThisDropdown();
        } else {
          this.selectActiveItem(event);
        }
      }
    }
  }


  private moveDown() {
    if (this.titleFieldClickable) {
      if (this.activeFieldIndex === -1) {
        this.activeFieldIndex = 0;
        this.activeSubfieldIndex = -1;
      } else if (this.activeSubfieldIndex < this.filteredItems[this.activeFieldIndex].subfields.length - 1) {
        this.activeSubfieldIndex++;
      } else {
        this.activeFieldIndex = (this.activeFieldIndex + 1) % this.filteredItems.length;
        this.activeSubfieldIndex = -1;
      }
    } else {
      let attempts = 0;
      const maxAttempts = this.filteredItems.length;

      do {
        if (this.activeFieldIndex === -1) {
          this.activeFieldIndex = 0;
          this.activeSubfieldIndex = 0;
        } else if (this.activeSubfieldIndex < this.filteredItems[this.activeFieldIndex].subfields.length - 1) {
          this.activeSubfieldIndex++;
          break;
        } else {
          this.activeFieldIndex = (this.activeFieldIndex + 1) % this.filteredItems.length;
          this.activeSubfieldIndex = 0;
        }
        attempts++;
      } while (
        this.filteredItems[this.activeFieldIndex].subfields.length === 0 &&
        attempts < maxAttempts
      );
    }

    this.scrollToActiveItem();
  }


  private moveUp() {
    if (this.titleFieldClickable) {
      if (this.activeSubfieldIndex === -1) {
        if (this.activeFieldIndex === 0) {
          this.activeFieldIndex = this.filteredItems.length - 1;
        } else {
          this.activeFieldIndex--;
        }
        this.activeSubfieldIndex = this.filteredItems[this.activeFieldIndex].subfields.length - 1;
      } else if (this.activeSubfieldIndex > 0) {
        this.activeSubfieldIndex--;
      } else {
        if (this.activeFieldIndex === 0) {
          this.activeFieldIndex = this.filteredItems.length - 1;
        } else {
          this.activeFieldIndex--;
        }
        this.activeSubfieldIndex = -1;
      }
    } else {
      let attempts = 0;
      const maxAttempts = this.filteredItems.length;

      do {
        if (this.activeFieldIndex === -1) {
          this.activeFieldIndex = this.filteredItems.length - 1;
          this.activeSubfieldIndex = this.filteredItems[this.activeFieldIndex].subfields.length - 1;
        } else if (this.activeSubfieldIndex > 0) {
          this.activeSubfieldIndex--;
          break;
        } else {
          this.activeFieldIndex = (this.activeFieldIndex - 1 + this.filteredItems.length) % this.filteredItems.length;
          this.activeSubfieldIndex = this.filteredItems[this.activeFieldIndex].subfields.length - 1;
        }
        attempts++;
      } while (
        this.filteredItems[this.activeFieldIndex].subfields.length === 0 &&
        attempts < maxAttempts
      );
    }

    this.scrollToActiveItem();
  }



  private selectActiveItem(event: Event) {
    if (this.activeFieldIndex >= 0) {
      const activeField = this.filteredItems[this.activeFieldIndex];
      if (this.activeSubfieldIndex === -1) {
        this.onSelectItem(activeField, event);
      } else {
        const activeSubfield = activeField.subfields[this.activeSubfieldIndex];
        this.onSelectSubfield(activeField, activeSubfield, event);
      }
    }
  }

  private scrollToActiveItem() {
    if (this.activeFieldIndex !== -1 && this.activeSubfieldIndex === -1) {
      const activeField = this.fieldItems.toArray()[this.activeFieldIndex];
      if (activeField) {
        activeField.nativeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }
    } else if (this.activeFieldIndex !== -1 && this.activeSubfieldIndex !== -1) {
      const activeField = this.fieldItems.toArray()[this.activeFieldIndex];
      if (activeField) {
        const subfieldList = activeField.nativeElement.querySelectorAll('.subfield-list .item');
        const activeSubfield = subfieldList[this.activeSubfieldIndex];
        if (activeSubfield) {
          activeSubfield.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
          });
        }
      }
    }
  }


  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
