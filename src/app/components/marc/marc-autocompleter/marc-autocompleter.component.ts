import { Component, Input, Output, EventEmitter, ViewChild, ElementRef, OnInit, OnDestroy, HostListener, AfterViewInit, ViewChildren, QueryList } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../services/dropdown.service';
import { MarcSearchService } from '../../../services/marc-search.service';
import { MarcApiService } from '../../../services/marc-api.service';
import { TranslateDropdownItem } from '../../../models/structured-dropdown-group.model';
import { ConnectionPositionPair } from '@angular/cdk/overlay';

@Component({
  selector: 'app-marc-autocompleter',
  templateUrl: './marc-autocompleter.component.html',
  styleUrl: './marc-autocompleter.component.scss'
})
export class MarcAutocompleterComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('inputField', { static: false }) inputField!: ElementRef<HTMLInputElement>;
  @ViewChild('textAreaRef') textAreaRef!: ElementRef<HTMLTextAreaElement>;

  @ViewChild('listRef') listRef!: ElementRef<HTMLElement>;
  @ViewChildren('itemRef') itemRefs!: QueryList<ElementRef<HTMLElement>>;

  @Input() id!: string;
  @Input() fullCode!: string;
  @Input() threshold: number = 0;
  @Input() highlightColor: string = 'black';
  @Input() styleClass: string;
  @Input() inputTerm: string = '';

  @Input() disabled: boolean = false;
  @Input() expanded: boolean = false;
  @Input() matchCase = false;
  @Input() useRegex = false;

  @Input() staticOptions: TranslateDropdownItem[] | null = null;
  @Input() showCodesRight: boolean = true;
  @Input() preferLabels: boolean = true;


  @Output() useRegexChange = new EventEmitter<boolean>();
  @Output() matchCaseChange = new EventEmitter<boolean>();
  @Output() inputTermChange = new EventEmitter<string>();
  @Output() autocompleterTermEntered = new EventEmitter<string>();
  @Output() expandedChange = new EventEmitter<boolean>();

  items: TranslateDropdownItem[] = [];
  loading: boolean = false;

  isOpen: boolean = false;
  isAutocompleteHovered = false;
  currentHoveredTermIndex: number = -1;

  isKeyboardVisible = false;
  keyboardPositions: ConnectionPositionPair[] = [
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -4
    }
  ];


  private subscription!: Subscription;

  constructor(
    private dropdownService: DropdownService,
    public marcSearchService: MarcSearchService,
    private api: MarcApiService,
    private elementRef: ElementRef<HTMLElement>,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    if (this.styleClass && this.inputField?.nativeElement) {
      this.inputField.nativeElement.classList.add(this.styleClass);
    }
  }

  ngAfterViewInit(): void {
    this.currentHoveredTermIndex = -1;
    this.subscription = this.dropdownService
      .registerDropdown(this.id)
      .subscribe((state) => {
        const wasOpen = this.isOpen;
        this.isOpen = state;

        if (state && !wasOpen) {
          this.focusInput();

          if ((this.inputTerm?.length ?? 0) >= this.threshold) {
            this.fetchAutocomplete();
          } else {
            this.items = [];
          }
        }
      });
  }

  onChangeInputModel(value: string): void {
    this.inputTerm = value;
    this.inputTermChange.emit(value);
    this.fetchAutocomplete();
  }

  onCleanInput(): void {
    this.inputTerm = '';
    this.inputTermChange.emit('');
    this.fetchAutocomplete();
    this.focusInput();

    this.dropdownService.openDropdown(this.id);
    if ((this.inputTerm?.length ?? 0) >= this.threshold) {
      this.fetchAutocomplete();
    }
  }

  onClickInput(e?: MouseEvent): void {
    const t = e?.target as HTMLElement | undefined;
    if (t && t.closest('.actions') && this.isOpen) return;

    this.focusInput();
    this.dropdownService.openDropdown(this.id);
  }


  onClickTextArea(e?: MouseEvent): void {
    this.dropdownService.closeAllDropdowns();
  }

  private focusInput(): void {
    setTimeout(() => {
      const el = this.expanded
        ? this.textAreaRef?.nativeElement
        : this.inputField?.nativeElement;
      if (!el) return;
      el.focus();
    }, 0);
  }

  onFocusInput(): void {
    this.isKeyboardVisible = true;
  }

  onBlurInput(): void {
    setTimeout(() => {
      this.isKeyboardVisible = false;
    }, 100);
  }

  onInsertChar(char: string): void {
    const el = this.expanded
      ? this.textAreaRef?.nativeElement
      : this.inputField?.nativeElement;

    if (!el) return;

    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const currentText = this.inputTerm || '';

    this.inputTerm = currentText.substring(0, start) + char + currentText.substring(end);

    this.inputTermChange.emit(this.inputTerm);

    if ((this.inputTerm?.length ?? 0) >= this.threshold) {
      this.fetchAutocomplete();
    }

    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + 1, start + 1);
    }, 0);
  }

  onTextAreaChange(value: string): void {
    this.inputTerm = value;
    this.inputTermChange.emit(value);
  }

  fetchAutocomplete(): void {
    this.items = [];
    const inputSearched = this.inputTerm;
    this.loading = true;

    if (this.staticOptions?.length) {
      this.items = this.filterStaticOptions(this.staticOptions, inputSearched);
      this.loading = false;
      return;
    }

    this.api
      .getAutocompleteResults(
        inputSearched,
        this.marcSearchService.query.library,
        this.marcSearchService.query.bases,
        this.fullCode
      )
      .subscribe((results) => {
        if (this.inputTerm === inputSearched) {
          const vals = (results ?? []).map(v => String(v));

          this.items = vals.map(v => ({
            code: v,
            translatedLabel: v,
            translate: false
          }));
        }
        this.loading = false;
        this.currentHoveredTermIndex = -1;
        setTimeout(() => this.listRef?.nativeElement?.scrollTo?.({ top: 0 }), 0);

      }, () => { this.loading = false; });

  }

  shouldShowCodeRight(opt: TranslateDropdownItem): boolean {
    if (!this.showCodesRight) return false;
    if (!opt?.code) return false;

    const label = this.getDisplayLabel(opt);
    return (label || '') !== (opt.code || '');
  }


  private norm(s: string): string {
    return (s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  getDisplayLabel(opt: TranslateDropdownItem): string {
    if (!this.preferLabels) return opt.code;
    return opt.translatedLabel || opt.code;
  }

  private filterStaticOptions(options: TranslateDropdownItem[], query: string): TranslateDropdownItem[] {
    const q = (query ?? '').trim();
    if (!q) return options;

    if (this.useRegex) {
      try {
        let pattern = q;
        const flags = this.matchCase ? '' : 'i';
        const re = new RegExp(pattern, flags);

        return options.filter(o => {
          const code = o.code ?? '';
          const label = this.getDisplayLabel(o);
          return re.test(code) || re.test(label);
        });
      } catch {
      }
    }

    const needle = this.norm(q);
    return options.filter(o => {
      const code = this.norm(o.code);
      const label = this.norm(this.getDisplayLabel(o));
      return code.includes(needle) || label.includes(needle);
    });
  }

  onClickSearchTerm(opt: TranslateDropdownItem): void {
    const term = opt.code ?? '';
    this.autocompleterTermEntered.emit(term);
    this.inputTerm = term;
    this.inputTermChange.emit(term);
    this.dropdownService.closeDropdown(this.id);
  }


  toggleExpanded(): void {
    if (this.expanded) {
      const firstLine = (this.inputTerm || '').split('\n')[0];
      if (firstLine !== this.inputTerm) {
        this.inputTerm = firstLine;
        this.inputTermChange.emit(this.inputTerm);
      }
    }
    this.expanded = !this.expanded;
    this.expandedChange.emit(this.expanded);
    this.focusInput();
  }

  onToggleMatchCase(): void {
    console.log('this.matchCase');

    this.matchCase = !this.matchCase;
    this.matchCaseChange.emit(this.matchCase);
  }

  onToggleUseRegex(): void {
    this.useRegex = !this.useRegex;
    this.useRegexChange.emit(this.useRegex);
  }

  highlightMatch(text: string): { before: string, match: string, after: string } {
    const query = this.inputTerm || '';
    if (!query) return { before: text, match: '', after: '' };

    try {
      let pattern = query;

      if (!this.useRegex) {
        pattern = pattern
          .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          .replace(/\\\*/g, '.*');
      }

      const flags = this.matchCase ? '' : 'i';
      const re = new RegExp(pattern, flags);
      const m = re.exec(text);
      if (!m) return { before: text, match: '', after: '' };

      const i = m.index;
      const matched = m[0];
      return {
        before: text.slice(0, i),
        match: matched,
        after: text.slice(i + matched.length)
      };
    } catch {
      const hay = this.matchCase ? text : text.toLowerCase();
      const needle = this.matchCase ? query : query.toLowerCase();
      const i = hay.indexOf(needle);
      if (i < 0) return { before: text, match: '', after: '' };
      return {
        before: text.slice(0, i),
        match: text.slice(i, i + needle.length),
        after: text.slice(i + needle.length)
      };
    }
  }

  private moveDown(): void {
    const items = this.items || [];
    const last = items.length - 1;
    if (last < 0) {
      this.currentHoveredTermIndex = -1;
      return;
    }

    if (this.currentHoveredTermIndex === -1) {
      this.currentHoveredTermIndex = 0;
      this.scrollActiveIntoView();
      return;
    }

    if (this.currentHoveredTermIndex >= last) {
      this.currentHoveredTermIndex = -1;
      return;
    }

    this.currentHoveredTermIndex++;
    this.scrollActiveIntoView();
  }

  private moveUp(): void {
    const items = this.items || [];
    const last = items.length - 1;
    if (last < 0) {
      this.currentHoveredTermIndex = -1;
      return;
    }

    if (this.currentHoveredTermIndex === -1) {
      this.currentHoveredTermIndex = last;
      this.scrollActiveIntoView();
      return;
    }

    if (this.currentHoveredTermIndex <= 0) {
      this.currentHoveredTermIndex = -1;
      return;
    }

    this.currentHoveredTermIndex--;
    this.scrollActiveIntoView();
  }


  private scrollActiveIntoView(): void {
    if (this.currentHoveredTermIndex < 0) return;

    const itemsArr = this.itemRefs?.toArray?.() ?? [];
    const el = itemsArr[this.currentHoveredTermIndex]?.nativeElement;
    if (!el) return;

    el.scrollIntoView({ block: 'nearest' });
  }


  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event): void {
    const clickedInside = this.elementRef.nativeElement.contains(event.target as Node);
    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.autocompleter')) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (!this.isOpen) return;

    const key = event.key;

    if (key === 'ArrowDown') {
      event.preventDefault();
      event.stopPropagation();
      this.moveDown();
      return;
    }

    if (key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      this.moveUp();
      return;
    }

    if (key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();

      if (this.currentHoveredTermIndex > -1) {
        const opt = (this.items || [])[this.currentHoveredTermIndex];
        if (opt) {
          this.onClickSearchTerm(opt);
          return;
        }
      }

      const term = this.inputTerm;
      this.autocompleterTermEntered.emit(term);
      this.inputTermChange.emit(term);
      this.dropdownService.closeDropdown(this.id);
      this.inputField?.nativeElement?.blur();
      return;
    }

    if (key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.dropdownService.closeDropdown(this.id);
      return;
    }
  }


  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
