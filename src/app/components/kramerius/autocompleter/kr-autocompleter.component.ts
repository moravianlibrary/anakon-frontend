import { Component, Input, Output, EventEmitter, ViewChild, ElementRef, OnInit, OnDestroy, HostListener } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Subscription, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { DropdownService } from '../../../services/dropdown.service';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { KrameriusTranslateService } from '../../../services/kramerius-translate.service';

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

  @Input() disabled = false;
  @Input() useRegex = false;

  @Output() useRegexChange = new EventEmitter<boolean>();
  @Output() inputTermChange = new EventEmitter<string>();
  @Output() autocompleterTermEntered = new EventEmitter<string>();

  items: string[] = [];
  loading: boolean = false;
  isAutocompleteHovered = false;
  activeIndex: number = -1;

  isOpen: boolean = false;

  private subscription!: Subscription;

  constructor(
    private dropdownService: DropdownService,
    private krameriusService: KrameriusSearchService,
    private elementRef: ElementRef,
    private sanitizer: DomSanitizer,
    private krTranslate: KrameriusTranslateService
  ) { }

  ngOnInit(): void {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;

      if (this.isOpen) {
        this.activeIndex = -1;
        this.focusInput();
        if (this.inputTerm.length >= this.threshold) {
          this.fetchAutocomplete();
        }
      }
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

  onClickInput(e?: MouseEvent): void {
    const t = e?.target as HTMLElement | undefined;
    if (t && t.closest('.actions') && this.isOpen) return;

    this.focusInput();

    if (this.inputTerm.length >= this.threshold) {
      this.dropdownService.openDropdown(this.id);
      this.fetchAutocomplete();
    }
  }

  private focusInput(): void {
    setTimeout(() => {
      const el = this.inputField?.nativeElement;
      if (!el) return;
      el.focus();
    }, 0);
  }

  onCleanInput(): void {
    this.inputTerm = '';
    this.inputTermChange.emit('');

    this.focusInput();

    if (this.inputTerm.length >= this.threshold) {
      this.dropdownService.openDropdown(this.id);
      this.fetchAutocomplete();
    }
  }

  onClickSearchTerm(term: string): void {
    this.autocompleterTermEntered.emit(term);
    this.inputTerm = term;
    this.inputTermChange.emit(term);
    this.dropdownService.closeDropdown(this.id);
  }

  onToggleUseRegex(): void {
    this.useRegex = !this.useRegex;
    this.useRegexChange.emit(this.useRegex);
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

  fetchAutocomplete(): void {
    const inputTerm = this.inputTerm;
    if (inputTerm.length < this.threshold) {
      this.items = [];
      return;
    }

    const baseDef = this.krTranslate.getDefinition(this.field);
    if (!baseDef) return;

    // Preferuj *.facet jen u "pojmenovaných" polí (kdy def.code není prázdné).
    // Pokud je code prázdné (např. title: 'authors.search', code: ''), ber rovnou *.search.
    const isUnnamed = !baseDef.code || baseDef.code.trim() === '';

    const pickFacetDef = (def: any) => {
      const raw = (def.code || def.title || '').trim();
      if (!raw) return def;

      // první kód (pro jistotu)
      const first = raw.split(/\s*,\s*/)[0];

      // už je to facet → vrať
      const m = first.match(/^(.+?)\.(search|facet)$/);
      if (m) {
        const base = m[1];
        const suffix = m[2];
        if (suffix === 'facet') return def;

        // jinak zkusit facet
        const facetKey = `${base}.facet`;
        const facetDef = this.krTranslate.getDefinition(facetKey);
        return facetDef || def;
      }

      // fallback heuristika: nahraď poslední segment na '.facet'
      if (first.includes('.')) {
        const guess = first.replace(/\.[^.]+$/, '.facet');
        const facetDef = this.krTranslate.getDefinition(guess);
        return facetDef || def;
      }

      return def;
    };

    // pokud je „nepojmenované“ (code je prázdné), nedělej facet fallback
    const effectiveDef = isUnnamed
      ? { ...baseDef, code: (baseDef.title || '').trim() }
      : pickFacetDef(baseDef);

    this.loading = true;

    const sortedLibraries = [...this.libraryScope];
    const priorityLibrary =
      sortedLibraries.find(lib => lib.code === 'cdk') ||
      sortedLibraries.find(lib => lib.code === 'mzk') ||
      sortedLibraries[0];

    const librariesToTry = [
      priorityLibrary,
      ...sortedLibraries.filter(lib => lib !== priorityLibrary),
    ];

    const tryNextLibrary = (remainingLibs: KrameriusLibrary[]): void => {
      if (remainingLibs.length === 0) {
        this.items = [];
        this.loading = false;
        return;
      }

      const library = remainingLibs[0];

      this.krameriusService
        .getAutocompleteResults(inputTerm, library, effectiveDef)
        .pipe(catchError(() => of([])))
        .subscribe(results => {

          // uživatel mezitím změnil vstup → tyto výsledky zahodíme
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

  @HostListener('document:keydown.arrowdown', ['$event'])
  onArrowDown(e: KeyboardEvent) {
    if (!this.isOpen || !this.items.length) return;
    e.preventDefault();
    this.activeIndex = (this.activeIndex + 1) % this.items.length;
  }

  @HostListener('document:keydown.arrowup', ['$event'])
  onArrowUp(e: KeyboardEvent) {
    if (!this.isOpen || !this.items.length) return;
    e.preventDefault();
    this.activeIndex = this.activeIndex < 0 ? this.items.length - 1 : this.activeIndex - 1;
  }


  @HostListener('document:keydown.enter', ['$event'])
  onEnterKey(event: KeyboardEvent) {
    if (!this.isOpen) return;

    event.preventDefault();
    event.stopPropagation();

    if (this.activeIndex >= 0 && this.activeIndex < this.items.length) {
      const picked = this.items[this.activeIndex];
      this.onClickSearchTerm(picked);
      return;
    }

    const term = (this.inputTerm || '').trim();
    if (term) {
      this.onClickSearchTerm(term);
      return;
    }

    this.dropdownService.closeDropdown(this.id);
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
