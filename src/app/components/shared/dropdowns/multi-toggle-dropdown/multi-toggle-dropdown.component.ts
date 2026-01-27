
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  Output
} from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';

@Component({
  selector: 'app-multi-toggle-dropdown',
  templateUrl: './multi-toggle-dropdown.component.html',
  styleUrl: './multi-toggle-dropdown.component.scss'
})
export class MultiToggleDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;

  /** Data */
  @Input() items: any[] = [];
  @Input() displayWith?: (item: any) => string;

  /** UI */
  @Input() title = '';
  @Input() itemsAreEmptyMessage: string = 'dropdown.empty';
  @Input() loading = false;
  @Input() disabled = false;

  @Input() showDefaultIcon = true;
  @Input() showDeleteIcon = true;
  @Input() alignRight = false;
  @Input() alignTop = false;

  @Input() btnStyleClasses: string[] = [];
  @Input() listStyleClasses: string[] = [];

  /** MODE: single vs multi */
  @Input() multiEnabled = false;
  @Output() multiEnabledChange = new EventEmitter<boolean>();

  /** Výběr */
  @Input() selectedItems: any[] = [];

  @Output() selectionsChange = new EventEmitter<any[]>();
  @Output() clearSelection = new EventEmitter<void>();

  isOpen = false;
  activeIndex = -1;

  private subscription!: Subscription;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef
  ) { }

  ngOnInit(): void {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
      if (state) this.activeIndex = -1;
    });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  labelOf(item: any): string {
    try {
      if (this.displayWith) return (this.displayWith(item) ?? '').toString();
      return (item ?? '').toString();
    } catch {
      return '';
    }
  }

  private normLabel(item: any): string {
    return this.labelOf(item).toUpperCase();
  }

  isSelected(item: any): boolean {
    const label = this.normLabel(item);
    return (this.selectedItems || []).some(x => this.normLabel(x) === label);
  }


  onToggleDropdown(event: Event): void {
    event.stopPropagation();
    if (this.disabled) return;

    if (!this.isOpen) {
      this.dropdownService.openDropdown(this.id);
      (event.target as HTMLElement)?.blur?.();
    } else {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  onSelectItem(item: any, event: Event): void {
    event.stopPropagation();
    if (this.disabled) return;

    // SINGLE režim (multiEnabled = false) => vždy nahradí výběr jednou položkou
    if (!this.multiEnabled) {
      this.selectedItems = [item];
      this.selectionsChange.emit(this.selectedItems);
      this.dropdownService.closeDropdown(this.id);
      return;
    }

    // MULTI režim => toggle položky v seznamu
    const isSelectedNow = this.isSelected(item);
    const label = this.normLabel(item);

    let next = [...(this.selectedItems || [])];

    if (isSelectedNow) {
      next = next.filter(x => this.normLabel(x) !== label);
    } else {
      next.push(item);
    }

    this.selectedItems = next;
    this.selectionsChange.emit(next);
  }


  onClearSelection(event: MouseEvent): void {
    event.stopPropagation();
    this.selectedItems = [];
    this.selectionsChange.emit([]);
    this.clearSelection.emit();
  }


  setMulti(value: boolean, event: MouseEvent): void {
    event.stopPropagation();

    if (this.multiEnabled === value) return;

    this.multiEnabled = value;
    this.multiEnabledChange.emit(value);

    if (value) {
      // přechod do multi – necháme výběr jak je
      this.selectedItems = this.selectedItems || [];
      this.selectionsChange.emit(this.selectedItems);
      return;
    }

    // přechod do single – necháme jen první položku
    const first = (this.selectedItems || [])[0] ?? null;
    this.selectedItems = first ? [first] : [];
    this.selectionsChange.emit(this.selectedItems);
  }


  get selectedCount(): number {
    return this.selectedItems?.length ?? 0;
  }


  get allSelected(): boolean {
    const all = this.items ?? [];
    if (!all.length) return false;

    const sel = this.selectedItems ?? [];
    if (sel.length !== all.length) return false;

    const selSet = new Set(sel.map(x => this.normLabel(x)));
    return all.every(i => selSet.has(this.normLabel(i)));
  }


  toggleAll(ev: MouseEvent): void {
    ev.stopPropagation();

    const all = this.items ?? [];
    if (!all.length) return;

    if (!this.multiEnabled) {
      this.multiEnabled = true;
      this.multiEnabledChange.emit(true);
    }

    if (this.allSelected) {
      const first = all[0] ?? null;
      this.selectedItems = first ? [first] : [];
      this.selectionsChange.emit(this.selectedItems);
      return;
    }

    this.selectedItems = [...all];
    this.selectionsChange.emit(this.selectedItems);
  }

  closeDropdown(): void {
    this.dropdownService.closeDropdown(this.id);
  }


  /** Klik mimo */
  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event): void {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);
    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.dropdown')) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  /** Keyboard nav – stejné jako tvůj dropdown (lehce upravené) */
  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (!this.isOpen) return;

    // nedělám preventDefault úplně na vše, jen na klávesy co řešíme
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      event.stopPropagation();
      this.moveDown();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      this.moveUp();
    } else if (event.key === 'Enter' && this.activeIndex > -1) {
      event.preventDefault();
      event.stopPropagation();
      const items = this.items || [];
      const item = items[this.activeIndex];
      if (item) this.onSelectItem(item, event);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.dropdownService.closeDropdown(this.id);
    }
  }

  private moveDown(): void {
    const items = this.items || [];
    if (!items.length) return;
    this.activeIndex = this.activeIndex < items.length - 1 ? this.activeIndex + 1 : 0;
  }

  private moveUp(): void {
    const items = this.items || [];
    if (!items.length) return;
    this.activeIndex = this.activeIndex > 0 ? this.activeIndex - 1 : items.length - 1;
  }
}
