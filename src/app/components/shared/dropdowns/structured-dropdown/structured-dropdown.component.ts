import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';
import { StructuredDropdownGroup, StructuredDropdownItem } from '../../../../models/structured-dropdown-group.model';

@Component({
  selector: 'app-structured-dropdown',
  templateUrl: './structured-dropdown.component.html',
  styleUrl: './structured-dropdown.component.scss'
})
export class StructuredDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() placeholder: string = '';
  @Input() inputText: string = '';
  @Input() items: StructuredDropdownGroup[] = [];

  @Input() titleFieldClickable: boolean = false;
  @Input() groupTitlesClickable: boolean = false;

  @Input() showIconsLeft: boolean = false;
  @Input() showCodesRight: boolean = false;

  @Input() showSelectedItem: boolean = true;
  @Input() selectedDisplay: 'title' | 'code' | 'both' = 'title';

  @Input() btnStyleClasses: string[] = [];
  @Input() listStyleClasses: string[] = [];

  @Input() showDefaultIcon: boolean = false;
  @Input() showInputIcon: boolean = false;

  @Output() selectionChange = new EventEmitter<{
    group?: StructuredDropdownGroup;
    groupItem?: StructuredDropdownItem;
    customValue?: string;
  }>();
  

  @ViewChild('inputField') inputField!: ElementRef;
  @ViewChildren('groupTitle') groupTitleElements!: QueryList<ElementRef>;
@ViewChildren('groupItem') groupItemElements!: QueryList<ElementRef>;


  isOpen: boolean = false;

  filteredItems: StructuredDropdownGroup[] = [];

  selectedTitle: string = '';
  selectedCode: string = '';

  activeGroupIndex: number = -1;
  activeGroupItemIndex: number = -1;

  private subscription!: Subscription;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef
  ) { }

  ngOnInit() {
    this.subscription = this.dropdownService
      .registerDropdown(this.id)
      .subscribe((state) => {
        this.isOpen = state;
        if (this.isOpen) {
          this.inputText = '';
          this.filterItems();
          setTimeout(() => {
            this.inputField?.nativeElement.focus();
          }, 0);
        }
      });
    this.filteredItems = this.items;
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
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
      this.closeDropdown();
    }
  }

  closeDropdown(clearInput = false) {
    this.dropdownService.closeDropdown(this.id);
  
    if (clearInput) {
      this.inputText = '';
    }
  
    this.filteredItems = this.items;
    this.resetActiveIndexes();
    this.inputField?.nativeElement.blur();
  }
  

  filterItems() {
    if (!this.inputText) {
      this.filteredItems = this.items;
      return;
    }

    this.filteredItems = this.items
      .map((group) => {
        const matchesTitle =
          group.groupTitle?.toLowerCase().includes(this.inputText.toLowerCase()) ||
          group.groupCode?.toLowerCase().includes(this.inputText.toLowerCase());

        const filteredItems = group.groupItems.filter(
          (item) =>
            item.groupItemTitle.toLowerCase().includes(this.inputText.toLowerCase()) ||
            item.groupItemCode?.toLowerCase().includes(this.inputText.toLowerCase())
        );

        if (matchesTitle || filteredItems.length > 0) {
          return {
            ...group,
            groupItems: filteredItems
          };
        }
        return null;
      })
      .filter((g) => g !== null) as StructuredDropdownGroup[];

    this.resetActiveIndexes();
  }

  onSelectGroup(group: StructuredDropdownGroup, event: Event) {
    event.stopPropagation();
    if (!this.groupTitlesClickable) return;

    this.emitSelection(group, undefined);
    this.setSelected(group.groupTitle, group.groupCode);
    this.closeDropdown();
  }

  onSelectItem(
    group: StructuredDropdownGroup,
    item: StructuredDropdownItem,
    event: Event
  ) {
    event.stopPropagation();
    this.emitSelection(group, item);
    this.setSelected(item.groupItemTitle, item.groupItemCode);
    this.closeDropdown();
  }  

  private emitSelection(
    group?: StructuredDropdownGroup,
    groupItem?: StructuredDropdownItem,
    customValue?: string
  ) {
    this.selectionChange.emit({
      group,
      groupItem,
      customValue
    });
  }
  

  private setSelected(title?: string, code?: string) {
    this.selectedTitle = title || '';
    this.selectedCode = code || '';
  
    if (this.selectedDisplay === 'title') {
      this.inputText = this.selectedTitle;
    } else if (this.selectedDisplay === 'code') {
      this.inputText = this.selectedCode;
    } else if (this.selectedDisplay === 'both') {
      this.inputText = this.selectedTitle;
    } else {
      this.inputText = '';
    }

    console.log('this.inputText: ',this.inputText);
    
  }
  
  


  private selectActiveItem(event: Event) {
    if (this.activeGroupIndex >= 0) {
      const group = this.filteredItems[this.activeGroupIndex];
      if (this.activeGroupItemIndex === -1) {
        if (this.groupTitlesClickable) {
          this.onSelectGroup(group, event);
        }
      } else {
        const item =
          group.groupItems[this.activeGroupItemIndex];
        this.onSelectItem(group, item, event);
      }
    }
  }
  
  private resetActiveIndexes() {
    this.activeGroupIndex = -1;
    this.activeGroupItemIndex = -1;
  }
  private moveDown() {
    if (this.filteredItems.length === 0) return;
  
    if (this.activeGroupIndex === -1) {
      this.activeGroupIndex = 0;
      this.activeGroupItemIndex =
        this.filteredItems[0].groupItems.length > 0 ? 0 : -1;
    } else if (
      this.activeGroupItemIndex <
      this.filteredItems[this.activeGroupIndex].groupItems.length - 1
    ) {
      this.activeGroupItemIndex++;
    } else {
      this.activeGroupIndex =
        (this.activeGroupIndex + 1) % this.filteredItems.length;
      this.activeGroupItemIndex =
        this.filteredItems[this.activeGroupIndex].groupItems.length > 0 ? 0 : -1;
    }
  
    this.scrollToActiveItem();
  }
  
  private moveUp() {
    if (this.filteredItems.length === 0) return;
  
    if (this.activeGroupIndex === -1) {
      this.activeGroupIndex = this.filteredItems.length - 1;
      this.activeGroupItemIndex =
        this.filteredItems[this.activeGroupIndex].groupItems.length > 0
          ? this.filteredItems[this.activeGroupIndex].groupItems.length - 1
          : -1;
    } else if (this.activeGroupItemIndex > 0) {
      this.activeGroupItemIndex--;
    } else {
      this.activeGroupIndex =
        (this.activeGroupIndex - 1 + this.filteredItems.length) %
        this.filteredItems.length;
      this.activeGroupItemIndex =
        this.filteredItems[this.activeGroupIndex].groupItems.length > 0
          ? this.filteredItems[this.activeGroupIndex].groupItems.length - 1
          : -1;
    }
  
    this.scrollToActiveItem();
  }

  private scrollToActiveItem() {
    // Pokud máme aktivní GroupTitle
    if (this.activeGroupIndex !== -1 && this.activeGroupItemIndex === -1) {
      const groupTitles = this.groupTitleElements?.toArray();
      const activeGroupTitle = groupTitles?.[this.activeGroupIndex];
  
      if (activeGroupTitle) {
        activeGroupTitle.nativeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest'
        });
      }
    }
    // Pokud máme aktivní GroupItem
    else if (this.activeGroupIndex !== -1 && this.activeGroupItemIndex !== -1) {
      // najdi všechny groupItem elementy
      const allGroupItems = this.groupItemElements?.toArray();
  
      // filtruj pouze ty, které patří do aktuální groupy
      let groupIndex = -1;
      let itemIndexInGroup = -1;
      let currentGroupCounter = -1;
  
      for (let i = 0; i < this.filteredItems.length; i++) {
        currentGroupCounter++;
        if (i === this.activeGroupIndex) {
          groupIndex = currentGroupCounter;
          break;
        }
        currentGroupCounter += this.filteredItems[i].groupItems.length;
      }
  
      if (groupIndex !== -1) {
        // vypočítej index v rámci všech položek
        const absoluteIndex = groupIndex + this.activeGroupItemIndex + 1;
        const activeItem = allGroupItems?.[absoluteIndex];
  
        if (activeItem) {
          activeItem.nativeElement.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest'
          });
        }
      }
    }
  }
  
  
  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    if (
      !this.elementRef.nativeElement.contains(event.target) &&
      this.isOpen
    ) {
      this.closeDropdown();
    }
  }

  @HostListener('document:keydown', ['$event'])
handleKeyboardEvent(event: KeyboardEvent) {
  if (this.isOpen) {
    if (event.key === 'ArrowDown') {
      this.moveDown();
      event.preventDefault();
    } else if (event.key === 'ArrowUp') {
      this.moveUp();
      event.preventDefault();
    } else if (event.key === 'Enter') {
      if (this.activeGroupIndex === -1 && this.inputText.trim() !== '') {
        // Uživatelská vlastní hodnota
        this.emitSelection(undefined, undefined, this.inputText.trim());
        this.setSelected(this.inputText.trim(), '');
        this.closeDropdown();
      } else {
        this.selectActiveItem(event);
      }
      event.preventDefault();
    }
  }
}

}
// export class StructuredDropdownComponent implements OnInit, OnDestroy {

//   @Input() id!: string;
//   @Input() placeholder: string = '';
//   @Input() items: StructuredDropdownGroup[] = [];

//   @Input() titleFieldClickable: boolean = false;
//   @Input() groupTitlesClickable: boolean = false;

//   @Input() showIconsLeft: boolean = false;
//   @Input() showCodesRight: boolean = false;

//   @Input() showSelectedItem: boolean = true;
//   @Input() selectedDisplay: 'title' | 'code' | 'both' = 'title';

//   @Input() btnStyleClasses: string[] = [];
//   @Input() listStyleClasses: string[] = [];

//   @Output() selectionChange = new EventEmitter<{
//     group?: StructuredDropdownGroup;
//     groupItem?: StructuredDropdownItem;
//   }>();
  
//   isOpen: boolean = false;
//   inputText: string = '';
//   filteredItems: StructuredDropdownGroup[] = [];
  
//   selectedTitle: string = '';
//   selectedCode: string = '';
  
//   activeGroupIndex: number = -1;
//   activeGroupItemIndex: number = -1;
  

//   @Input() id!: string;
//   @Input() placeholder: string = '';
//   @Input() showPlaceholder: boolean = true;
//   @Input() title: string = '';
//   @Input() items: MARCSearchField[] = [];
//   @Input() changeTitle: boolean = false;
//   @Input() alignRight: boolean = false;
//   @Input() alignTop: boolean = false;

//   @Input() styleClass: string;
//   @Input() titleFieldClickable: boolean = false;
//   @Input() showGreyTitle: boolean = false;

//   @Input() selectedItem: string = '';
//   @Input() showSelectedItem: boolean = false;

//   @Input() showIcon: boolean = false;
//   @Input() showDefaultIcon: boolean = false;

//   @Input() loading: boolean = false;


//   @Input() btnStyleClasses: string[];
//   @Input() listStyleClasses: string[];

//   @Output() selectionChange = new EventEmitter<any>();

//   @ViewChild('inputField') inputField: ElementRef;
//   @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

//   @ViewChildren('fieldItem') fieldItems!: QueryList<ElementRef>;
//   @ViewChildren('subfieldItem') subfieldItems!: QueryList<ElementRef>;

//   isOpen: boolean = false;
//   filteredItems: MARCSearchField[] = [];
//   inputText: string = '';
//   private subscription!: Subscription;
//   activeFieldIndex: number = -1;
//   activeSubfieldIndex: number = -1;

//   dataFieldInput: string = '';
//   dataSubfieldInput: string = '';
//   controlFieldInput: string = '';
//   controlIndexFromInput: string = '';
//   controlIndexToInput: string = '';

//   constructor(
//     private dropdownService: DropdownService,
//     private elementRef: ElementRef) { }

//   ngOnInit() {
//     this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
//       this.isOpen = state;
//       if (this.isOpen) {
//         this.inputText = '';
//         this.filterItems();
//         this.resetActiveIndexes();
//         setTimeout(() => {
//           this.inputField?.nativeElement.focus();
//         }, 0);

//       }
//     });
//     this.filteredItems = this.items;
//   }

//   ngOnChanges(changes: SimpleChanges) {
//     if (changes['items']) {
//       this.filteredItems = this.items;
//     }
//   }

//   onToggleDropdown(event: Event) {
//     event.stopPropagation();

//     if (!this.isOpen) {
//       this.dropdownService.openDropdown(this.id);
//       setTimeout(() => {
//         this.inputField?.nativeElement.focus();
//       }, 0);
//     } else {
//       this.closeThisDropdown();
//     }
//   }


//   filterItems() {
//     this.filteredItems = this.items
//       .map((field: MARCSearchField) => {
//         if (this.inputText.length >= 4) {
//           const fieldCode = this.inputText.slice(0, 3);
//           const subfieldCode = this.inputText.slice(3);

//           if (field.code === fieldCode) {
//             const filteredSubfields = field.subfields.filter(subfield =>
//               subfield.code === subfieldCode
//             );

//             if (filteredSubfields.length > 0) {
//               return {
//                 ...field,
//                 subfields: filteredSubfields,
//               };
//             }
//           }
//         }

//         if (
//           field.name.toLowerCase().includes(this.inputText.toLowerCase()) ||
//           field.code.toLowerCase().includes(this.inputText.toLowerCase())
//         ) {
//           return field;
//         }

//         const filteredSubfields = field.subfields.filter(subfield =>
//           subfield.name.toLowerCase().includes(this.inputText.toLowerCase()) ||
//           subfield.code.toLowerCase().includes(this.inputText.toLowerCase())
//         );

//         if (filteredSubfields.length > 0) {
//           return {
//             ...field,
//             subfields: filteredSubfields,
//           };
//         }

//         return null;
//       })
//       .filter(field => field !== null) as MARCSearchField[];

//     this.setActiveIndex();
//   }


//   private setActiveIndex() {
//     this.activeFieldIndex = -1;
//     this.activeSubfieldIndex = -1;

//     if (this.inputText.length >= 4) {
//       const fieldCode = this.inputText.slice(0, 3);
//       const subfieldCode = this.inputText.slice(3);

//       const matchingField = this.filteredItems.find(field => field.code === fieldCode);
//       if (matchingField) {
//         const matchingSubfieldIndex = matchingField.subfields.findIndex(subfield => subfield.code === subfieldCode);

//         if (matchingSubfieldIndex !== -1) {
//           this.activeFieldIndex = this.filteredItems.indexOf(matchingField);
//           this.activeSubfieldIndex = matchingSubfieldIndex;
//           return;
//         }
//       }
//     }

//     if (this.inputText.length === 3 && this.titleFieldClickable) {
//       const matchingField = this.filteredItems.find(field => field.code === this.inputText);
//       if (matchingField) {
//         this.activeFieldIndex = this.filteredItems.indexOf(matchingField);
//         this.activeSubfieldIndex = -1;
//       }
//     }
//   }

//   onSelectItem(item: any, event: Event) {
//     event.stopPropagation();

//     if (!this.titleFieldClickable) {
//       return;
//     }
//     this.selectionChange.emit({ item });
//     if (this.changeTitle) {
//       if (this.showGreyTitle) {
//         this.showPlaceholder = true;
//         this.title = '';
//       }
//       else {
//         this.title = item.name;
//       }
//     }
//     this.closeThisDropdown();
//   }

//   onSelectSubfield(item: MARCSearchField, subfield: MARCSearchSubfield, event: Event) {
//     event.stopPropagation();

//     this.selectionChange.emit({ item, subfield });

//     if (this.changeTitle) {
//       if (this.showGreyTitle) {
//         this.greyTitle = item.name;
//         this.blackTitle = subfield.name;
//       }
//       else {
//         this.blackTitle = item.name;
//       }
//       this.greyTitle = item.name;
//     }
//     this.closeThisDropdown();
//   }

//   onAddDataClicked(event: Event) {
//     event.stopPropagation();
//     const item = new MARCSearchField(this.dataFieldInput, '', []);
//     const subfield = new MARCSearchSubfield(this.dataSubfieldInput, '');
//     this.selectionChange.emit({ item, subfield });

//     this.closeThisDropdown();
//   }

//   onAddControlClicked(event: Event) {
//     event.stopPropagation();

//     const item = new MARCSearchField(this.controlFieldInput, '', []);
//     const subfield = new MARCSearchSubfield(this.controlIndexFromInput + '-' + this.controlIndexToInput, '');
//     this.selectionChange.emit({ item, subfield });

//     this.closeThisDropdown();
//   }

//   closeThisDropdown() {
//     this.dropdownService.closeDropdown(this.id);
//     this.inputText = '';
//     this.dataFieldInput = '';
//     this.dataSubfieldInput = '';
//     this.controlFieldInput = '';
//     this.controlIndexFromInput = '';
//     this.controlIndexToInput = '';
//     this.filteredItems = this.items;
//     this.resetActiveIndexes();
//   }

//   private resetActiveIndexes() {
//     this.activeFieldIndex = -1;
//     this.activeSubfieldIndex = -1;
//   }


//   @HostListener('document:click', ['$event'])
//   onClickOutside(event: Event) {
//     const clickedInside = this.elementRef.nativeElement.contains(event.target);

//     if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.dropdown')) {
//       this.closeThisDropdown();
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   handleKeyboardEvent(event: KeyboardEvent) {


//     if (this.isOpen) {
//       if (event.key === 'ArrowDown') {
//         this.moveDown();
//       } else if (event.key === 'ArrowUp') {
//         this.moveUp();
//       } else if (event.key === 'Enter') {
//         if (this.activeFieldIndex === -1 && this.inputText.length >= 3) {
//           const fieldCode = this.inputText.slice(0, 3);
//           const subfieldCode = this.inputText.slice(3);
//           const item = new MARCSearchField(fieldCode.toUpperCase(), '', []);
//           const subfield = new MARCSearchSubfield(subfieldCode, '');
//           this.selectionChange.emit({ item, subfield });
//           this.closeThisDropdown();
//         } else {
//           this.selectActiveItem(event);
//         }
//       }
//     }
//   }


//   private moveDown() {
//     if (this.titleFieldClickable) {
//       if (this.activeFieldIndex === -1) {
//         this.activeFieldIndex = 0;
//         this.activeSubfieldIndex = -1;
//       } else if (this.activeSubfieldIndex < this.filteredItems[this.activeFieldIndex].subfields.length - 1) {
//         this.activeSubfieldIndex++;
//       } else {
//         this.activeFieldIndex = (this.activeFieldIndex + 1) % this.filteredItems.length;
//         this.activeSubfieldIndex = -1;
//       }
//     } else {
//       let attempts = 0;
//       const maxAttempts = this.filteredItems.length;

//       do {
//         if (this.activeFieldIndex === -1) {
//           this.activeFieldIndex = 0;
//           this.activeSubfieldIndex = 0;
//         } else if (this.activeSubfieldIndex < this.filteredItems[this.activeFieldIndex].subfields.length - 1) {
//           this.activeSubfieldIndex++;
//           break;
//         } else {
//           this.activeFieldIndex = (this.activeFieldIndex + 1) % this.filteredItems.length;
//           this.activeSubfieldIndex = 0;
//         }
//         attempts++;
//       } while (
//         this.filteredItems[this.activeFieldIndex].subfields.length === 0 &&
//         attempts < maxAttempts
//       );
//     }

//     this.scrollToActiveItem();
//   }


//   private moveUp() {
//     if (this.titleFieldClickable) {
//       if (this.activeSubfieldIndex === -1) {
//         if (this.activeFieldIndex === 0) {
//           this.activeFieldIndex = this.filteredItems.length - 1;
//         } else {
//           this.activeFieldIndex--;
//         }
//         this.activeSubfieldIndex = this.filteredItems[this.activeFieldIndex].subfields.length - 1;
//       } else if (this.activeSubfieldIndex > 0) {
//         this.activeSubfieldIndex--;
//       } else {
//         if (this.activeFieldIndex === 0) {
//           this.activeFieldIndex = this.filteredItems.length - 1;
//         } else {
//           this.activeFieldIndex--;
//         }
//         this.activeSubfieldIndex = -1;
//       }
//     } else {
//       let attempts = 0;
//       const maxAttempts = this.filteredItems.length;

//       do {
//         if (this.activeFieldIndex === -1) {
//           this.activeFieldIndex = this.filteredItems.length - 1;
//           this.activeSubfieldIndex = this.filteredItems[this.activeFieldIndex].subfields.length - 1;
//         } else if (this.activeSubfieldIndex > 0) {
//           this.activeSubfieldIndex--;
//           break;
//         } else {
//           this.activeFieldIndex = (this.activeFieldIndex - 1 + this.filteredItems.length) % this.filteredItems.length;
//           this.activeSubfieldIndex = this.filteredItems[this.activeFieldIndex].subfields.length - 1;
//         }
//         attempts++;
//       } while (
//         this.filteredItems[this.activeFieldIndex].subfields.length === 0 &&
//         attempts < maxAttempts
//       );
//     }

//     this.scrollToActiveItem();
//   }



//   private selectActiveItem(event: Event) {
//     if (this.activeFieldIndex >= 0) {
//       const activeField = this.filteredItems[this.activeFieldIndex];
//       if (this.activeSubfieldIndex === -1) {
//         this.onSelectItem(activeField, event);
//       } else {
//         const activeSubfield = activeField.subfields[this.activeSubfieldIndex];
//         this.onSelectSubfield(activeField, activeSubfield, event);
//       }
//     }
//   }

//   private scrollToActiveItem() {
//     if (this.activeFieldIndex !== -1 && this.activeSubfieldIndex === -1) {
//       const activeField = this.fieldItems.toArray()[this.activeFieldIndex];
//       if (activeField) {
//         activeField.nativeElement.scrollIntoView({
//           behavior: 'smooth',
//           block: 'nearest',
//         });
//       }
//     } else if (this.activeFieldIndex !== -1 && this.activeSubfieldIndex !== -1) {
//       const activeField = this.fieldItems.toArray()[this.activeFieldIndex];
//       if (activeField) {
//         const subfieldList = activeField.nativeElement.querySelectorAll('.subfield-list .item');
//         const activeSubfield = subfieldList[this.activeSubfieldIndex];
//         if (activeSubfield) {
//           activeSubfield.scrollIntoView({
//             behavior: 'smooth',
//             block: 'nearest',
//           });
//         }
//       }
//     }
//   }


//   ngOnDestroy() {
//     if (this.subscription) {
//       this.subscription.unsubscribe();
//     }
//   }
// }
