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
import { Subscription, of, from } from 'rxjs';
import { catchError, concatMap, toArray, map } from 'rxjs/operators';
import { DropdownService } from '../../../services/dropdown.service';
import { MarcSearchService } from '../../../services/marc-search.service';
import { ApiService } from '../../../services/api.service';


@Component({
  selector: 'app-marc-autocompleter',
  templateUrl: './marc-autocompleter.component.html',
  styleUrl: './marc-autocompleter.component.scss'
})
export class MarcAutocompleterComponent implements OnInit, OnDestroy {
  @ViewChild('inputField', { static: true }) inputField!: ElementRef;

  @Input() id!: string;
  @Input() fullCode!: string;
  @Input() threshold: number = 0;
  @Input() highlightColor: string = 'black';
  @Input() styleClass: string;
  @Input() inputTerm: string = '';

  @Output() inputTermChange = new EventEmitter<string>();
  @Output() autocompleterTermEntered = new EventEmitter<string>();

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
    private api: ApiService,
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

  onInputModelChange(value: string): void {
    this.inputTerm = value;
    this.inputTermChange.emit(value);
    this.fetchAutocomplete();
  }

  onInputClick(): void {
    if (this.inputTerm.length >= this.threshold) {
      this.dropdownService.openDropdown(this.id);
      this.fetchAutocomplete();
    }
  }

  fetchAutocomplete(): void {
    this.items = [];
    const inputSearched = this.inputTerm;
    this.api.getAutocompleteResults(inputSearched, this.marcSearchService.query.library, this.marcSearchService.query.base, this.fullCode).subscribe((results) => {
      if (this.inputTerm === inputSearched) {
        this.items = results;
      }
    });
  }

  onSearchTermClicked(term: string): void {
    this.autocompleterTermEntered.emit(term);
    this.inputTerm = term;
    this.inputTermChange.emit(term);
    this.dropdownService.closeDropdown(this.id);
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

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
