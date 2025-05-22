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
  isAutocompleteHovered = false;
  currentHoveredTerm: string = '';
  currentHoveredTermIndex: number = -1;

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

  fetchAutocomplete(): void {
    if (this.inputTerm.length < this.threshold) {
      this.items = [];
      return;
    }

    this.loading = true;

    const prioritizedCodes = ['cdk', 'mzk'];
    const prioritizedLibraries = this.libraryScope
      .filter(lib => prioritizedCodes.includes(lib.code))
      .sort((a, b) => prioritizedCodes.indexOf(a.code) - prioritizedCodes.indexOf(b.code));
    const otherLibraries = this.libraryScope.filter(lib => !prioritizedCodes.includes(lib.code));
    const allLibraries = [...prioritizedLibraries, ...otherLibraries];

    let regex: RegExp | null = null;
    if (this.inputTerm.trim() !== '' && this.inputTerm.trim() !== '*') {
      const parts = this.inputTerm.toLowerCase().split('*').map(p => p.trim()).filter(Boolean);
      const escapedParts = parts.map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      const regexPattern = escapedParts.join('.*');
      regex = new RegExp(regexPattern, 'i');
    }

    from(allLibraries).pipe(
      concatMap(library =>
        this.krameriusService.getAutocompleteResults(this.inputTerm, library, this.field).pipe(
          catchError(() => of([])),
          map(results => (!regex ? results : results.filter(term => regex!.test(term))))
        )
      ),
      toArray(),
      map(resultsArray => {
        const flat = resultsArray.flat();
        const seen = new Set<string>();
        return flat.filter(term => {
          if (seen.has(term)) return false;
          seen.add(term);
          return true;
        });
      })
    ).subscribe(results => {
      this.items = results;
      this.loading = false;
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
