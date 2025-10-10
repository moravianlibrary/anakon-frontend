import { Component, Input, Output, EventEmitter, ViewChild, ElementRef, OnInit, OnDestroy, HostListener } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../services/dropdown.service';
import { MarcSearchService } from '../../../services/marc-search.service';
import { MarcApiService } from '../../../services/marc-api.service';

@Component({
  selector: 'app-marc-autocompleter',
  templateUrl: './marc-autocompleter.component.html',
  styleUrl: './marc-autocompleter.component.scss'
})
export class MarcAutocompleterComponent implements OnInit, OnDestroy {
  @ViewChild('inputField', { static: false }) inputField!: ElementRef<HTMLInputElement>;
  @ViewChild('textAreaRef') textAreaRef!: ElementRef<HTMLTextAreaElement>;

  @Input() id!: string;
  @Input() fullCode!: string;
  @Input() threshold: number = 0;
  @Input() highlightColor: string = 'black';
  @Input() styleClass: string;
  @Input() inputTerm: string = '';

  @Input() expanded: boolean = false;
  @Input() matchCase = false;
  @Input() useRegex = false;

  @Output() useRegexChange = new EventEmitter<boolean>();
  @Output() matchCaseChange = new EventEmitter<boolean>();
  @Output() inputTermChange = new EventEmitter<string>();
  @Output() autocompleterTermEntered = new EventEmitter<string>();
  @Output() expandedChange = new EventEmitter<boolean>();

  items: string[] = [];
  loading: boolean = false;

  isOpen: boolean = false;
  isAutocompleteHovered = false;
  currentHoveredTerm: string = '';
  currentHoveredTermIndex: number = -1;

  hasFocus = false; // NEW

  private subscription!: Subscription;

  constructor(
    private dropdownService: DropdownService,
    private marcSearchService: MarcSearchService,
    private api: MarcApiService,
    private elementRef: ElementRef<HTMLElement>,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    this.subscription = this.dropdownService
      .registerDropdown(this.id)
      .subscribe((state) => {
        this.isOpen = state;
        if (state) {
          this.focusInput();
          this.fetchAutocomplete();
        }
      });

    // volitelné – přidání styleClass
    if (this.styleClass && this.inputField?.nativeElement) {
      this.inputField.nativeElement.classList.add(this.styleClass);
    }
  }

  onFocusIn(): void { this.hasFocus = true; }
  onFocusOut(evt: FocusEvent): void {
    const next = evt.relatedTarget as Node | null;
    if (next && this.elementRef.nativeElement.contains(next)) return;
    this.hasFocus = false;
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
  }

  onClickInput(evt?: MouseEvent): void {
    const t = evt?.target as HTMLElement | undefined;
    // Klik uvnitř action-toolbaru ignoruj (a neotvírej dropdown znovu)
    if (t && t.closest('.actions')) return;

    this.focusInput();

    this.dropdownService.openDropdown(this.id);
    if ((this.inputTerm?.length ?? 0) >= this.threshold) {
      this.fetchAutocomplete();
    }
  }

  private focusInput(): void {
    // Fokus do správného prvku dle režimu
    setTimeout(() => {
      const el = this.expanded ? this.textAreaRef?.nativeElement : this.inputField?.nativeElement;
      el?.focus();
      (el as HTMLInputElement | HTMLTextAreaElement)?.select?.();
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

    this.api
      .getAutocompleteResults(inputSearched, this.marcSearchService.query.library, this.marcSearchService.query.base, this.fullCode)
      .subscribe((results) => {
        if (this.inputTerm === inputSearched) {
          this.items = results;
          this.loading = false;
        } else {
          this.loading = false;
        }
      }, () => { this.loading = false; });
  }

  onClickSearchTerm(term: string): void {
    this.autocompleterTermEntered.emit(term);
    this.inputTerm = term;
    this.inputTermChange.emit(term);
    this.dropdownService.closeDropdown(this.id);
  }

  toggleExpanded(): void {
    if (this.expanded) {
      // při návratu na single-line vezmeme jen první řádek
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

  // NEW: toggly
  onToggleMatchCase(): void {
    this.matchCase = !this.matchCase;
    this.matchCaseChange.emit(this.matchCase);
  }

  onToggleUseRegex(): void {
    this.useRegex = !this.useRegex;
    this.useRegexChange.emit(this.useRegex);
  }

  // zvýraznění respektuje matchCase / regex
  highlightMatch(text: string): { before: string, match: string, after: string } {
    const query = this.inputTerm || '';
    if (!query) return { before: text, match: '', after: '' };

    try {
      let pattern = query;

      if (!this.useRegex) {
        // escape + * → .* (wildcard)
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
      // nevalidní regex → fallback na prostý indexOf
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

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event): void {
    const clickedInside = this.elementRef.nativeElement.contains(event.target as Node);
    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.autocompleter')) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isOpen && event.key === 'Enter') {
      const term = this.inputTerm;
      this.autocompleterTermEntered.emit(term);
      this.inputTermChange.emit(term);
      this.dropdownService.closeDropdown(this.id);
      this.inputField?.nativeElement?.blur();
      event.preventDefault();
    }
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}


// import { Component, Input, Output, EventEmitter, ViewChild, ElementRef, OnInit, OnDestroy, HostListener } from '@angular/core';
// import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
// import { Subscription } from 'rxjs';
// import { DropdownService } from '../../../services/dropdown.service';
// import { MarcSearchService } from '../../../services/marc-search.service';
// import { MarcApiService } from '../../../services/marc-api.service';

// @Component({
//   selector: 'app-marc-autocompleter',
//   templateUrl: './marc-autocompleter.component.html',
//   styleUrl: './marc-autocompleter.component.scss'
// })
// export class MarcAutocompleterComponent implements OnInit, OnDestroy {
//   @ViewChild('inputField', { static: false }) inputField!: ElementRef;
//   @ViewChild('textAreaRef') textAreaRef!: ElementRef<HTMLTextAreaElement>;

//   @Input() id!: string;
//   @Input() fullCode!: string;
//   @Input() threshold: number = 0;
//   @Input() highlightColor: string = 'black';
//   @Input() styleClass: string;
//   @Input() inputTerm: string = '';
//   @Input() expanded: boolean = false;
//   @Input() matchCase = false;
//   @Input() useRegex = false;

//   @Output() useRegexChange = new EventEmitter<boolean>();
//   @Output() matchCaseChange = new EventEmitter<boolean>();
//   @Output() inputTermChange = new EventEmitter<string>();
//   @Output() autocompleterTermEntered = new EventEmitter<string>();
//   @Output() expandedChange = new EventEmitter<boolean>();

//   items: string[] = [];
//   loading: boolean = false;

//   isOpen: boolean = false;
//   isAutocompleteHovered = false;
//   currentHoveredTerm: string = '';
//   currentHoveredTermIndex: number = -1;

//   private subscription!: Subscription;

//   constructor(
//     private dropdownService: DropdownService,
//     private marcSearchService: MarcSearchService,
//     private api: MarcApiService,
//     private elementRef: ElementRef,
//     private sanitizer: DomSanitizer
//   ) { }

//   ngOnInit(): void {
//     this.subscription = this.dropdownService
//       .registerDropdown(this.id)
//       .subscribe((state) => {
//         this.isOpen = state;
//         if (state) {
//           this.focusInput();
//           this.fetchAutocomplete();
//         }
//       });

//     if (this.styleClass && this.inputField?.nativeElement) {
//       this.inputField.nativeElement.classList.add(this.styleClass);
//     }
//   }


//   onChangeInputModel(value: string): void {
//     this.inputTerm = value;
//     this.inputTermChange.emit(value);
//     this.fetchAutocomplete();
//   }

//   onCleanInput(): void {
//     this.inputTerm = '';
//     this.inputTermChange.emit('');
//     this.fetchAutocomplete();
//   }

//   onClickInput(evt?: MouseEvent): void {
//     const t = evt?.target as HTMLElement | undefined;
//     if (t && (t.closest('.toggle-mode-btn') || t.closest('mat-icon'))) {
//       return;
//     }
//     this.focusInput();

//     if ((this.inputTerm?.length ?? 0) >= this.threshold) {
//       this.dropdownService.openDropdown(this.id);
//       this.fetchAutocomplete();
//     } else {
//       this.dropdownService.openDropdown(this.id);
//     }
//   }

//   private focusInput(): void {
//     if (this.inputField?.nativeElement) {
//       setTimeout(() => {
//         const el = this.inputField.nativeElement;
//         el.focus();
//         el.selectAll();
//       }, 0);
//     }
//   }

//   onTextAreaChange(value: string): void {
//     this.inputTerm = value;
//     this.inputTermChange.emit(value);
//   }

//   fetchAutocomplete(): void {
//     this.items = [];
//     const inputSearched = this.inputTerm;
//     this.loading = true;

//     console.log(this.fullCode);


//     this.api.getAutocompleteResults(inputSearched, this.marcSearchService.query.library, this.marcSearchService.query.base, this.fullCode).subscribe((results) => {
//       if (this.inputTerm === inputSearched) {
//         this.items = results;
//         this.loading = false;
//       }
//       this.loading = false;
//     });
//   }

//   onClickSearchTerm(term: string): void {
//     this.autocompleterTermEntered.emit(term);
//     this.inputTerm = term;
//     this.inputTermChange.emit(term);
//     this.dropdownService.closeDropdown(this.id);
//   }

//   toggleExpanded(): void {
//     if (this.expanded) {
//       const firstLine = this.inputTerm.split('\n')[0];
//       this.inputTerm = firstLine;
//       this.inputTermChange.emit(this.inputTerm);
//     }

//     this.expanded = !this.expanded;
//     this.expandedChange.emit(this.expanded);
//   }


//   highlightMatch(text: string): { before: string, match: string, after: string } {
//     const query = this.inputTerm?.toLowerCase() || '';
//     const index = text.toLowerCase().indexOf(query);
//     if (index === -1) return { before: text, match: '', after: '' };

//     return {
//       before: text.slice(0, index),
//       match: text.slice(index, index + query.length),
//       after: text.slice(index + query.length),
//     };
//   }

//   getFormattedResult(result: string): SafeHtml {
//     if (!this.inputTerm || this.inputTerm.trim() === '') {
//       return this.sanitizer.bypassSecurityTrustHtml(result);
//     }
//     const parts = this.inputTerm.split('*').map(p => p.trim()).filter(Boolean);
//     const escapedParts = parts.map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
//     const regex = new RegExp(escapedParts.join('|'), 'gi');
//     const highlighted = result.replace(regex, match => `<span style="color: ${this.highlightColor}; font-weight: bold;">${match}</span>`);
//     return this.sanitizer.bypassSecurityTrustHtml(highlighted);
//   }

//   @HostListener('document:click', ['$event'])
//   onClickOutside(event: Event): void {
//     const clickedInside = this.elementRef.nativeElement.contains(event.target);
//     if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.autocompleter')) {
//       this.dropdownService.closeDropdown(this.id);
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   handleKeyboardEvent(event: KeyboardEvent) {
//     if (this.isOpen) {
//       if (event.key === 'Enter') {
//         const term = this.inputTerm;
//         this.autocompleterTermEntered.emit(term);
//         this.inputTermChange.emit(term);
//         this.dropdownService.closeDropdown(this.id);
//         this.inputField.nativeElement.blur();

//         event.preventDefault();
//       }
//     }
//   }

//   ngOnDestroy(): void {
//     this.subscription.unsubscribe();
//   }
// }