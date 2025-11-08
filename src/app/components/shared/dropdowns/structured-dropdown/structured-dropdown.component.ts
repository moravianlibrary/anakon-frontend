import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';
import { StructuredDropdownGroup, StructuredDropdownItem } from '../../../../models/structured-dropdown-group.model';

@Component({
  selector: 'app-structured-dropdown',
  templateUrl: './structured-dropdown.component.html',
  styleUrl: './structured-dropdown.component.scss'
})

export class StructuredDropdownComponent implements OnInit, OnChanges, OnDestroy {
  @Input() id!: string;
  @Input() placeholder: string = '';
  @Input() itemPlaceholder: string = 'přidá zadaný kód';
  @Input() inputText: string = '';
  @Input() items: StructuredDropdownGroup[] = [];
  @Input() title: string = '';
  @Input() code: string = '';

  @Input() groupTitlesClickable: boolean = false;

  @Input() showIconsLeft: boolean = false;
  @Input() showCodesRight: boolean = false;

  @Input() showSelectedItem: boolean = true;
  @Input() displayCode: boolean = false;

  @Input() deletePreviousInputValue: boolean = true;
  @Input() toggleDropdown: boolean = true;


  @Input() btnStyleClasses: string[] = [];
  @Input() listStyleClasses: string[] = [];

  @Input() showDefaultIcon: boolean = false;
  @Input() showInputIcon: boolean = false;
  @Input() showDeleteIcon: boolean = false;
  @Input() showRegexIcon: boolean = false;
  @Input() inputIcon: string = '';

  @Input() disabled: boolean = false;
  @Input() resetKey: any;

  @Input() isMarcDropdown: boolean = false;
  @Input() isMarcSubfieldDropdown: boolean = false;

  @Input() useRegex = false;

  @Output() selectionChange = new EventEmitter<{
    groupCode: string;
    itemCode?: string;
  }>();

  @Output() selectionChangeTitle = new EventEmitter<{
    groupTitle: string;
    itemTitle?: string;
  }>();

  @Output() clearSelection = new EventEmitter<void>();

  @Output() useRegexChange = new EventEmitter<boolean>();


  @ViewChild('inputField') inputField!: ElementRef;
  @ViewChildren('groupTitle') groupTitleElements!: QueryList<ElementRef>;
  @ViewChildren('groupItem') groupItemElements!: QueryList<ElementRef>;

  isOpen: boolean = false;

  filteredItems: StructuredDropdownGroup[] = [];

  activeFlatIndex: number = -1;

  flatItems: Array<{
    type: 'groupTitle' | 'item',
    groupIndex: number,
    itemIndex?: number
  }> = [];

  flatIndexMap: {
    [groupIdx: number]: {
      groupTitle?: number;
      items: number[];
    }
  } = {};

  private previousSelectedText: string = '';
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
          this.filterItems();
          setTimeout(() => {
            this.inputField?.nativeElement.focus();
          }, 0);
        }
      });
    this.filteredItems = this.items;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['resetKey']) {
      this.clearInternalSelection();
    }
  }

  private rebuildFlatItems() {
    this.flatItems = [];
    this.flatIndexMap = {};

    this.filteredItems.forEach((group, groupIndex) => {
      this.flatIndexMap[groupIndex] = {
        items: []
      };

      if (this.groupTitlesClickable) {
        this.flatItems.push({
          type: 'groupTitle',
          groupIndex
        });
        this.flatIndexMap[groupIndex].groupTitle = this.flatItems.length - 1;
      }

      group.groupItems.forEach((item, itemIndex) => {
        this.flatItems.push({
          type: 'item',
          groupIndex,
          itemIndex
        });
        this.flatIndexMap[groupIndex].items[itemIndex] = this.flatItems.length - 1;
      });
    });

    this.activeFlatIndex = -1;
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  onToggleDropdown(event: Event) {
    event.stopPropagation();

    if (this.disabled) {
      return;
    }
    if (!this.isOpen) {

      if (this.deletePreviousInputValue) {
        this.previousSelectedText = this.inputText;
        this.inputText = '';
      }
      else {
        if (!this.inputText && (this.title || this.code)) {
          this.inputText = this.displayCode && this.code ? this.code : this.title;
        }
      }

      this.filteredItems = this.items;

      this.dropdownService.openDropdown(this.id);
      setTimeout(() => {
        this.inputField?.nativeElement.focus();
      }, 0);
    } else {
      if (this.toggleDropdown) {
        this.closeDropdown(true);

      }
    }
  }

  onClearSelection(event: MouseEvent) {
    event.stopPropagation();
    this.inputText = '';
    this.clearSelection.emit();
  }

  closeDropdown(clearInput = false) {
    this.dropdownService.closeDropdown(this.id);

    if (clearInput) {
      this.inputText = this.previousSelectedText;
    }

    this.previousSelectedText = '';

    this.filteredItems = this.items;
    this.resetActiveIndexes();
    this.inputField?.nativeElement.blur();
  }

  private parseMarcInput(raw: string): { code: string; rest: string } {
    const txt = (raw || '').trim();
    if (!txt) return { code: '', rest: '' };

    if (this.isMarcSubfieldDropdown) {
      return { code: '', rest: txt.toLowerCase() }
    }

    const compact = txt.replace(/[.\s]+/g, '');
    const m = compact.match(/^(ldr|leader)(\d+(?:-\d+)?)?$/i);
    if (m) {
      return { code: 'LEADER', rest: (m[2] ?? '') };
    }

    const code = compact.slice(0, 3).toUpperCase();
    let rest = compact.slice(3);

    const num = parseInt(code, 10);
    const isCF = (code === 'LEADER') || (!isNaN(num) && num < 10);
    if (!isCF) rest = rest.toLowerCase();

    return { code, rest };
  }

  onToggleUseRegex(): void {
    this.useRegex = !this.useRegex;
    this.useRegexChange.emit(this.useRegex);
  }


  filterItems() {
    if (!this.inputText) {
      this.filteredItems = this.items;
      this.rebuildFlatItems();
      return;
    }

    const search = this.inputText.toLowerCase();

    this.filteredItems = this.items
      .map((group) => {
        const groupSearchValues: string[] = [];

        if (group.groupTitle) {
          groupSearchValues.push(group.groupTitle.toLowerCase());
        }

        if (this.showCodesRight && group.groupCode) {
          groupSearchValues.push(group.groupCode.toLowerCase());
        }

        const matchesGroup = groupSearchValues.some((val) =>
          val.includes(search)
        );

        if (matchesGroup) {
          return {
            ...group,
            groupItems: group.groupItems
          };
        } else {
          const filteredItems = group.groupItems.filter((item) => {
            const itemSearchValues: string[] = [];

            if (item.groupItemTitle) {
              itemSearchValues.push(item.groupItemTitle.toLowerCase());
            }

            if (this.showCodesRight && item.groupItemCode) {
              itemSearchValues.push(item.groupItemCode.toLowerCase());
            }

            return itemSearchValues.some((val) =>
              val.includes(search)
            );
          });

          if (filteredItems.length > 0) {
            return {
              ...group,
              groupItems: filteredItems
            };
          } else {
            if (this.isMarcDropdown && this.showCodesRight && group.groupCode) {
              const groupCode = group.groupCode;
              const searchPrefix = search.slice(0, 3);

              if (searchPrefix === groupCode) {
                const searchRest = search.slice(3);

                const filteredItems = group.groupItems.filter((item) => {
                  const itemSearchValues: string[] = [];

                  if (item.groupItemCode) {
                    itemSearchValues.push(item.groupItemCode.toLowerCase());
                  }

                  return itemSearchValues.some((val) =>
                    val.includes(searchRest)
                  );
                });

                if (filteredItems.length > 0) {
                  return {
                    ...group,
                    groupItems: filteredItems
                  };
                }

              }
            }
          }
        }

        return null;
      })
      .filter((g) => g !== null) as StructuredDropdownGroup[];

    this.rebuildFlatItems();
  }

  onSelectGroup(group: StructuredDropdownGroup, event: Event) {
    event.stopPropagation();
    if (!this.groupTitlesClickable) return;
    this.emitSelection(group.groupCode || '', '', group.groupTitle || '', '');
    this.setSelected(group, undefined);
    this.closeDropdown();
  }

  onSelectItem(
    group: StructuredDropdownGroup,
    item: StructuredDropdownItem,
    event: Event
  ) {
    event.stopPropagation();
    this.emitSelection(group.groupCode || '', item.groupItemCode || '', group.groupTitle || '', item.groupItemTitle || '');
    this.setSelected(group, item);
    this.closeDropdown();
  }

  private emitSelection(
    groupCode: string,
    groupItemCode: string,
    groupTitle: string,
    itemTitle: string) {

    this.selectionChange.emit({
      groupCode: groupCode || '',
      itemCode: groupItemCode || ''
    });

    this.selectionChangeTitle.emit({
      groupTitle: groupTitle || '',
      itemTitle: itemTitle || ''
    });
  }

  private setSelected(group?: StructuredDropdownGroup, item?: StructuredDropdownItem) {
    const groupTitle = group?.groupTitle || '';
    const groupCode = group?.groupCode || '';
    const itemTitle = item?.groupItemTitle || '';
    const itemCode = item?.groupItemCode || '';

    // Pokud není vybrána žádná hodnota, nezasahuj do inputText
    if (!group && !item) {
      this.inputText = '';
      return;
    }

  }

  private selectActiveItem(event: Event) {
    if (this.activeFlatIndex === -1) return;

    const flat = this.flatItems[this.activeFlatIndex];

    if (flat.type === 'groupTitle') {
      const group = this.filteredItems[flat.groupIndex];
      if (this.groupTitlesClickable) {
        this.onSelectGroup(group, event);
      }
    } else if (flat.type === 'item') {
      const group = this.filteredItems[flat.groupIndex];
      const item = group.groupItems[flat.itemIndex!];
      this.onSelectItem(group, item, event);
    }
  }

  private resetActiveIndexes() {
    this.activeFlatIndex = -1;
  }

  private moveDown() {
    if (this.flatItems.length === 0) return;

    if (this.activeFlatIndex < this.flatItems.length - 1) {
      this.activeFlatIndex++;
    } else {
      this.activeFlatIndex = 0;
    }

    this.scrollToActiveItem();
  }

  private moveUp() {
    if (this.flatItems.length === 0) return;

    if (this.activeFlatIndex > 0) {
      this.activeFlatIndex--;
    } else {
      this.activeFlatIndex = -1;
    }

    this.scrollToActiveItem();
  }

  private scrollToActiveItem() {
    if (this.activeFlatIndex === -1) return;

    const flat = this.flatItems[this.activeFlatIndex];
    if (!flat) return;

    if (flat.type === 'groupTitle') {
      const groupTitleEl = this.groupTitleElements?.toArray()[flat.groupIndex];
      groupTitleEl?.nativeElement.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    } else if (flat.type === 'item') {
      const allGroupItems = this.groupItemElements?.toArray();

      let absoluteIndex = 0;
      for (let i = 0; i < flat.groupIndex; i++) {
        if (this.groupTitlesClickable) {
          absoluteIndex += 1;
        }
        absoluteIndex += this.filteredItems[i].groupItems.length;
      }
      if (this.groupTitlesClickable) {
        absoluteIndex += 1;
      }
      absoluteIndex += flat.itemIndex ?? 0;

      const activeItem = allGroupItems?.[absoluteIndex];
      activeItem?.nativeElement.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }

  private clearInternalSelection() {
    this.inputText = '';
  }


  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    if (
      !this.elementRef.nativeElement.contains(event.target) &&
      this.isOpen
    ) {
      this.closeDropdown(true);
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
        if (this.activeFlatIndex === -1 && this.inputText.trim() !== '') {
          const custom = this.inputText.trim();

          if (this.isMarcDropdown) {
            const { code, rest } = this.parseMarcInput(custom);

            this.emitSelection(code, rest, '', '');
          } else {
            this.emitSelection(custom, '', '', custom);
          }

          this.closeDropdown();
        } else {
          this.selectActiveItem(event);
        }
        event.preventDefault();
      }
    }
  }

}
