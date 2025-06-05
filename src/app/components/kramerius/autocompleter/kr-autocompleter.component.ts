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
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';

@Component({
  selector: 'app-kr-autocompleter',
  templateUrl: './kr-autocompleter.component.html',
  styleUrls: ['./kr-autocompleter.component.scss']
})
export class AutocompleterComponent implements OnInit, OnDestroy {
  @ViewChild('inputField', { static: true }) inputField!: ElementRef;

  @Input() id!: string;
  @Input() field!: string;
  @Input() libraryScope: KrameriusLibrary[] = [];
  @Input() threshold: number = 0;
  @Input() highlightColor: string = 'black';
  @Input() styleClass: string;
  @Input() inputTerm: string = '';

  @Output() inputTermChange = new EventEmitter<string>();
  @Output() autocompleterTermEntered = new EventEmitter<string>();


  items: string[] = [];
  loading: boolean = false;

  isOpen: boolean = false;

  private subscription!: Subscription;

  constructor(
    private dropdownService: DropdownService,
    private krameriusService: KrameriusSearchService,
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

  onSearchTermClicked(term: string): void {
    this.autocompleterTermEntered.emit(term);
    this.inputTerm = term;
    this.inputTermChange.emit(term);
    this.dropdownService.closeDropdown(this.id);
  }

  fetchAutocomplete(): void {
    const inputTerm = this.inputTerm;
    if (inputTerm.length < this.threshold) {
      this.items = [];
      return;
    }

    this.loading = true;

    const prioritizedCodes = ['cdk', 'mzk'];
    const sortedLibraries = [...this.libraryScope];
    const priorityLibrary =
      sortedLibraries.find(lib => lib.code === 'cdk') ||
      sortedLibraries.find(lib => lib.code === 'mzk') ||
      sortedLibraries[0];

    const librariesToTry = [
      priorityLibrary,
      ...sortedLibraries.filter(lib => lib !== priorityLibrary),
    ];

    let regex: RegExp | null = null;
    if (inputTerm.trim() !== '' && inputTerm.trim() !== '*') {
      const parts = inputTerm.toLowerCase().split('*').map(p => p.trim()).filter(Boolean);
      const escapedParts = parts.map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      const regexPattern = escapedParts.join('.*');
      regex = new RegExp(regexPattern, 'i');
    }

    const tryNextLibrary = (remainingLibs: KrameriusLibrary[]): void => {
      if (remainingLibs.length === 0) {
        this.items = [];
        this.loading = false;
        return;
      }

      const library = remainingLibs[0];

      this.krameriusService.getAutocompleteResults(inputTerm, library, this.field).pipe(
        catchError(() => of([])),
        map(results => (!regex ? results : results.filter(term => regex!.test(term))))
      ).subscribe(results => {

        if (this.inputTerm !== inputTerm) {
          this.loading = false;
          return;
        }

        if (results.length > 0) {
          const seen = new Set<string>();
          this.items = results.filter(term => {
            if (seen.has(term)) return false;
            seen.add(term);
            return true;
          });
          this.loading = false;
        } else {
          tryNextLibrary(remainingLibs.slice(1));
        }
      });
    };

    tryNextLibrary(librariesToTry);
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
