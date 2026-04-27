import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';
import { StructuredDropdownGroup, StructuredDropdownItem } from '../../../../models/structured-dropdown-group.model';
import { TranslateService } from '@ngx-translate/core';
import { determineFieldType } from '../../../../utils/marc-utils';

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

  @Input() groupTitlesClickable: 'no' | 'yes' | 'onlyControl' = 'no';

  @Input() showIconsLeft: boolean = false;
  @Input() showCodesRight: boolean = false;

  @Input() selectedGroupCode: string = '';
  @Input() selectedItemCode: string = '';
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

  @ViewChild('trigger', { read: ElementRef }) triggerElement!: ElementRef;
  @ViewChild('menu') menuElement?: ElementRef;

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
  private scrollListenerFn: any;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef,
    private translate: TranslateService
  ) { }

  ngOnInit() {
    this.subscription = this.dropdownService
      .registerDropdown(this.id)
      .subscribe((state) => {
        this.isOpen = state;
        if (this.isOpen) {
          this.filterItems();
          setTimeout(() => {
            this.calculateMenuPosition();
            this.inputField?.nativeElement.focus();
          }, 0);
        }
      });

    this.filteredItems = this.items || [];
    this.rebuildFlatItems();

    this.scrollListenerFn = this.onGlobalScroll.bind(this);
    window.addEventListener('scroll', this.scrollListenerFn, true);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['resetKey']) {
      this.clearInternalSelection();
    }

    if (changes['items']) {
      if (!this.inputText) {
        this.filteredItems = this.items || [];
      } else {
        this.filterItems();
      }
      this.rebuildFlatItems();
    }
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    if (this.scrollListenerFn) {
      window.removeEventListener('scroll', this.scrollListenerFn, true);
    }
  }

  private rebuildFlatItems() {
    this.flatItems = [];
    this.flatIndexMap = {};

    (this.filteredItems || []).forEach((group, groupIndex) => {
      const groupItems = group.groupItems || [];

      this.flatIndexMap[groupIndex] = {
        items: []
      };

      if (this.isGroupTitleClickable(group)) {
        this.flatItems.push({
          type: 'groupTitle',
          groupIndex
        });
        this.flatIndexMap[groupIndex].groupTitle = this.flatItems.length - 1;
      }

      groupItems.forEach((item, itemIndex) => {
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
          const raw = this.displayCode && this.code ? this.code : this.title;
          const t = this.translate.instant(raw || '');
          this.inputText = t && t !== raw ? t : (raw || '');
        }
      }

      this.filteredItems = this.items || [];

      this.dropdownService.openDropdown(this.id);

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

    this.filteredItems = this.items || [];
    this.resetActiveIndexes();
    this.inputField?.nativeElement.blur();
  }

  calculateMenuPosition() {
    if (!this.triggerElement || !this.menuElement) return;

    const triggerRect = this.triggerElement.nativeElement.getBoundingClientRect();
    const menuEl = this.menuElement.nativeElement;

    const viewportHeight = window.innerHeight;
    const estimatedMenuHeight = 300;
    const offset = 4;

    menuEl.style.top = 'auto';
    menuEl.style.bottom = 'auto';

    menuEl.style.left = `${triggerRect.left}px`;

    const spaceBelow = viewportHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top;

    if (spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow) {
      menuEl.style.bottom = `${viewportHeight - triggerRect.top + offset}px`;
    } else {
      menuEl.style.top = `${triggerRect.bottom + offset}px`;
    }
  }

  private onGlobalScroll(event: Event) {
    if (this.isOpen) {
      if (this.menuElement && this.menuElement.nativeElement.contains(event.target)) {
        return;
      }
      this.closeDropdown(true);
    }
  }

  isGroupTitleClickable(group: StructuredDropdownGroup): boolean {
    if (this.groupTitlesClickable === 'yes') return true;
    if (this.groupTitlesClickable === 'no') return false;
    if (this.groupTitlesClickable === 'onlyControl') {
      return determineFieldType(group.groupCode || '') === 'cf';
    }
    return false;
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    if (!this.elementRef.nativeElement.contains(event.target) && this.isOpen) {
      this.closeDropdown(true);
    }
  }

  @HostListener('window:resize')
  onResize() {
    if (this.isOpen) {
      this.closeDropdown(true);
    }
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

  private norm(s: string): string {
    return (s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  isSelected(group: any, item?: any): boolean {
    if (!this.showSelectedItem) return false;

    if (!this.selectedGroupCode && !this.selectedItemCode) return false;

    if (item) {
      const groupMatch = group.groupCode === this.selectedGroupCode;
      const itemMatch = item.code === this.selectedItemCode;
      return groupMatch && itemMatch;
    } else {
      return group.groupCode === this.selectedGroupCode && !this.selectedItemCode;
    }
  }

  getTooltipText(container: HTMLElement, titleText: string | any, codeText: string | any, placeholderText: string): string | null {
    if (this.isOpen || !container) {
      return null;
    }

    let isOverflowing = false;

    const spans = container.querySelectorAll('span');
    spans.forEach(span => {
      if (span.scrollWidth > span.clientWidth) {
        isOverflowing = true;
      }
    });

    if (isOverflowing) {
      if (titleText || codeText) {
        return [titleText, codeText].filter(Boolean).join(' ');
      }
      return placeholderText;
    }

    return null;
  }

  filterItems() {
    if (!this.inputText) {
      this.filteredItems = this.items || [];
      this.rebuildFlatItems();
      setTimeout(() => this.calculateMenuPosition(), 0);
      return;
    }

    const search = this.norm(this.inputText);

    this.filteredItems = (this.items || [])
      .map(group => {
        const groupSearchValues: string[] = [];

        if (group.groupTitle) {
          groupSearchValues.push(this.getSearchableLabel(group.groupTitle, (group as any).translate));
        }

        if (this.showCodesRight && group.groupCode) {
          groupSearchValues.push(this.norm(group.groupCode));
        }

        const matchesGroup = groupSearchValues.some(val => val.includes(search));

        const groupItems = group.groupItems || [];
        const filteredItems = groupItems.filter(item => {
          const itemSearchValues: string[] = [];

          if (item.title) {
            itemSearchValues.push(this.getSearchableLabel(item.title, item.translate));
          }

          if (this.showCodesRight && item.code) {
            itemSearchValues.push(this.norm(item.code));
          }

          return itemSearchValues.some(val => val.includes(search));
        });

        if (matchesGroup) {
          return { ...group, groupItems };
        }

        if (filteredItems.length > 0) {
          return { ...group, groupItems: filteredItems };
        }

        return null;
      })
      .filter((g) => g !== null) as StructuredDropdownGroup[];

    this.rebuildFlatItems();

    setTimeout(() => this.calculateMenuPosition(), 0);
  }

  onSelectGroup(group: StructuredDropdownGroup, event: Event) {
    event.stopPropagation();
    if (!this.isGroupTitleClickable(group)) return;
    this.emitSelection(group.groupCode || '', '', group.groupTitle || '', '');
    this.closeDropdown();
  }

  onSelectItem(
    group: StructuredDropdownGroup,
    item: StructuredDropdownItem,
    event: Event
  ) {
    event.stopPropagation();
    this.emitSelection(group.groupCode || '', item.code || '', group.groupTitle || '', item.title || '');
    this.closeDropdown();
  }

  private emitSelection(
    groupCode: string,
    code: string,
    groupTitle: string,
    itemTitle: string) {

    this.selectionChange.emit({
      groupCode: groupCode || '',
      itemCode: code || ''
    });

    this.selectionChangeTitle.emit({
      groupTitle: groupTitle || '',
      itemTitle: itemTitle || ''
    });
  }

  private selectActiveItem(event: Event) {
    if (this.activeFlatIndex === -1) return;

    const flat = this.flatItems[this.activeFlatIndex];

    if (flat.type === 'groupTitle') {
      const group = this.filteredItems[flat.groupIndex];
      if (this.isGroupTitleClickable(group)) {
        this.onSelectGroup(group, event);
      }
    } else if (flat.type === 'item') {
      const group = this.filteredItems[flat.groupIndex];
      const item = group.groupItems[flat.itemIndex!];
      this.onSelectItem(group, item, event);
    }
  }

  private getSearchableLabel(raw: string | undefined, translateFlag?: boolean): string {
    if (!raw) return '';

    if (translateFlag) {
      const t = this.translate.instant(raw);
      if (t && t !== raw) {
        return this.norm(t);
      }
    }

    return this.norm(raw);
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
        if (this.isGroupTitleClickable(this.filteredItems[i])) {
          absoluteIndex += 1;
        }
        absoluteIndex += this.filteredItems[i].groupItems.length;
      }

      if (this.isGroupTitleClickable(this.filteredItems[flat.groupIndex])) {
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
        if (this.activeFlatIndex === -1) {
          const custom = this.inputText.trim();

          if (custom === '') {
            this.closeDropdown();
          }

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