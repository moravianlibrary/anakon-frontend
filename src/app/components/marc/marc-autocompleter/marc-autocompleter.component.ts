import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewChild,
  ElementRef,
  OnInit,
  OnDestroy,
  HostListener
} from '@angular/core';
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
  @ViewChild('inputField', { static: false }) inputField!: ElementRef;
  @ViewChild('textAreaRef') textAreaRef!: ElementRef<HTMLTextAreaElement>;

  @Input() id!: string;
  @Input() fullCode!: string;
  @Input() threshold: number = 0;
  @Input() highlightColor: string = 'black';
  @Input() styleClass: string;
  @Input() inputTerm: string = '';
  @Input() expanded: boolean = false;

  @Output() inputTermChange = new EventEmitter<string>();
  @Output() autocompleterTermEntered = new EventEmitter<string>();
  @Output() expandedChange = new EventEmitter<boolean>();

  items: string[] = [];
  loading: boolean = false;

  isOpen: boolean = false;
  isAutocompleteHovered = false;
  currentHoveredTerm: string = '';
  currentHoveredTermIndex: number = -1;

  private subscription!: Subscription;

  constructor(
    private dropdownService: DropdownService,
    private marcSearchService: MarcSearchService,
    private api: MarcApiService,
    private elementRef: ElementRef,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
    });

    if (this.styleClass) {
      this.inputField.nativeElement.classList.add(this.styleClass);
    }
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
    if (t && (t.closest('.toggle-mode-btn') || t.closest('mat-icon'))) {
      return;
    }
    this.focusInput();

    if ((this.inputTerm?.length ?? 0) >= this.threshold) {
      this.dropdownService.openDropdown(this.id);
      this.fetchAutocomplete();
    } else {
      this.dropdownService.openDropdown(this.id);
    }
  }

  private focusInput(): void {
    if (this.inputField?.nativeElement) {
      setTimeout(() => {
        const el = this.inputField.nativeElement;
        el.focus();
        el.selectAll();
      }, 0);
    }
  }

  onTextAreaChange(value: string): void {
    this.inputTerm = value;
    this.inputTermChange.emit(value);
  }

  fetchAutocomplete(): void {
    this.items = [];
    const inputSearched = this.inputTerm;
    this.loading = true;

    console.log(this.fullCode);


    this.api.getAutocompleteResults(inputSearched, this.marcSearchService.query.library, this.marcSearchService.query.base, this.fullCode).subscribe((results) => {
      if (this.inputTerm === inputSearched) {
        this.items = results;
        this.loading = false;
      }
      this.loading = false;
    });
  }

  onClickSearchTerm(term: string): void {
    this.autocompleterTermEntered.emit(term);
    this.inputTerm = term;
    this.inputTermChange.emit(term);
    this.dropdownService.closeDropdown(this.id);
  }

  toggleExpanded(): void {
    if (this.expanded) {
      const firstLine = this.inputTerm.split('\n')[0];
      this.inputTerm = firstLine;
      this.inputTermChange.emit(this.inputTerm);
    }

    this.expanded = !this.expanded;
    this.expandedChange.emit(this.expanded);
  }


  highlightMatch(text: string): { before: string, match: string, after: string } {
    const query = this.inputTerm?.toLowerCase() || '';
    const index = text.toLowerCase().indexOf(query);
    if (index === -1) return { before: text, match: '', after: '' };

    return {
      before: text.slice(0, index),
      match: text.slice(index, index + query.length),
      after: text.slice(index + query.length),
    };
  }

  getFormattedResult(result: string): SafeHtml {
    if (!this.inputTerm || this.inputTerm.trim() === '') {
      return this.sanitizer.bypassSecurityTrustHtml(result);
    }
    const parts = this.inputTerm.split('*').map(p => p.trim()).filter(Boolean);
    const escapedParts = parts.map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(escapedParts.join('|'), 'gi');
    const highlighted = result.replace(regex, match => `<span style="color: ${this.highlightColor}; font-weight: bold;">${match}</span>`);
    return this.sanitizer.bypassSecurityTrustHtml(highlighted);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event): void {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);
    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.autocompleter')) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isOpen) {
      if (event.key === 'Enter') {
        const term = this.inputTerm;
        this.autocompleterTermEntered.emit(term);
        this.inputTermChange.emit(term);
        this.dropdownService.closeDropdown(this.id);
        this.inputField.nativeElement.blur();

        event.preventDefault();
      }
    }
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}


// import {
//   Component,
//   Input,
//   Output,
//   EventEmitter,
//   ViewChild,
//   ElementRef,
//   OnInit,
//   OnDestroy,
//   HostListener
// } from '@angular/core';
// import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
// import { Subscription, of, from } from 'rxjs';
// import { catchError, concatMap, toArray, map } from 'rxjs/operators';
// import { DropdownService } from '../../../services/dropdown.service';
// import { MarcSearchService } from '../../../services/marc-search.service';
// import { ApiService } from '../../../services/api.service';


// @Component({
//   selector: 'app-marc-autocompleter',
//   templateUrl: './marc-autocompleter.component.html',
//   styleUrl: './marc-autocompleter.component.scss'
// })
// export class MarcAutocompleterComponent implements OnInit, OnDestroy {
//   @ViewChild('inputField', { static: true }) inputField!: ElementRef;

//   @Input() id!: string;
//   @Input() fullCode!: string;
//   @Input() threshold: number = 0;
//   @Input() highlightColor: string = 'black';
//   @Input() styleClass: string;
//   @Input() inputTerm: string = '';

//   @Output() inputTermChange = new EventEmitter<string>();
//   @Output() autocompleterTermEntered = new EventEmitter<string>();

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
//     private api: ApiService,
//     private elementRef: ElementRef,
//     private sanitizer: DomSanitizer
//   ) { }

//   ngOnInit(): void {
//     this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
//       this.isOpen = state;
//     });

//     if (this.styleClass) {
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

//   onClickInput(): void {
//     if (this.inputTerm.length >= this.threshold) {
//       this.dropdownService.openDropdown(this.id);
//       this.fetchAutocomplete();
//     }
//   }

//   fetchAutocomplete(): void {
//     this.items = [];
//     const inputSearched = this.inputTerm;
//     this.loading = true;

//     this.api.getAutocompleteResults(inputSearched, this.marcSearchService.query.library, this.marcSearchService.query.base, this.fullCode).subscribe((results) => {
//       if (this.inputTerm === inputSearched) {
//         this.items = results;
//         this.loading = false;
//       }
//       this.loading = false;
//     });
//   }

//   onClickSearchTerm(term: string): void {
//     console.log('here');

//     this.autocompleterTermEntered.emit(term);
//     this.inputTerm = term;
//     this.inputTermChange.emit(term);
//     this.dropdownService.closeDropdown(this.id);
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

//   ngOnDestroy(): void {
//     this.subscription.unsubscribe();
//   }
// }
