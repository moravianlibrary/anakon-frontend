import { Component, Input, SimpleChanges, OnChanges, EventEmitter, Output, HostListener, ViewChild, ElementRef, OnInit, OnDestroy } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../services/dropdown.service';

@Component({
  selector: 'app-autocompleter',
  templateUrl: './autocompleter.component.html',
  styleUrl: './autocompleter.component.scss'
})
export class AutocompleterComponent implements OnChanges, OnInit, OnDestroy {

  @ViewChild('inputField', { static: true }) inputField: ElementRef;

  @Input() id!: string;
  @Input() threshold: number = 0;
  @Input() public highlightColor: string = 'black';
  @Input() styleClass: string;
  @Input() items: any[] = [];
  @Input() inputTerm: string = '';

  @Output() inputTermChanged = new EventEmitter<string>();
  @Output() inputTermEntered = new EventEmitter<string>();
  @Output() inputTermSearched = new EventEmitter<string>();
  @Output() inputTermCleared = new EventEmitter();
  @Output() autocompleterTermEntered = new EventEmitter<string>();
  @Output() inputTermChange: EventEmitter<string> = new EventEmitter<string>();

  isOpen: boolean = false;
  currentHoveredTerm: string = '';
  currentHoveredTermIndex: number = -1;
  isAutocompleteHovered = false;

  showClear = false;
  showSearch = false;

  private subscription!: Subscription;

  constructor(private sanitizer: DomSanitizer,
    private dropdownService: DropdownService,
    private elementRef: ElementRef) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
    });
    if (this.styleClass !== undefined) {
      this.inputField.nativeElement.classList.add(this.styleClass);
    }
    if (this.inputTermCleared.observers.length > 0) {
      this.showClear = true;
    }
    if (this.inputTermSearched.observers.length > 0) {
      this.showSearch = true;
    }
  }

  clearSearchTerm() {
    this.inputTerm = '';
    this.inputTermCleared.emit();
  }

  searchClicked() {
    this.inputTermSearched.emit(this.inputTerm);
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isOpen) {

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.navigateAutocomplete('up');

      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.navigateAutocomplete('down');
      }
    }
  }

  navigateAutocomplete(direction: 'up' | 'down') {

    this.isAutocompleteHovered = true;
    let nextIndex: number = -1;
    if (direction === 'up') {
      if (this.currentHoveredTermIndex > 0) {
        nextIndex = this.currentHoveredTermIndex - 1;
      } else {
        this.isAutocompleteHovered = false;
      }
    } else {
      nextIndex = this.currentHoveredTermIndex < this.items.length - 1 ? this.currentHoveredTermIndex + 1 : this.items.length - 1;
    }
    this.currentHoveredTerm = this.items[nextIndex];
    this.currentHoveredTermIndex = nextIndex;

    const element = document.getElementsByClassName('hovered')[0];
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'start' });
    }

  }

  onInputChange(event: any) {
    this.inputTerm = event.target.value;

    this.inputTermChange.emit(this.inputTerm);
    this.inputTermChanged.emit(this.inputTerm);

    this.currentHoveredTerm = '';
    this.currentHoveredTermIndex = -1;

    if (this.inputTerm.length > this.threshold) {
      this.dropdownService.openDropdown(this.id);
    } else {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  onSubmit() {
    if (this.isAutocompleteHovered) {
      this.autocompleterTermEntered.emit(this.currentHoveredTerm);
    } else {
      this.inputTermEntered.emit(this.inputTerm);
    }
    this.inputTerm = '';
    this.dropdownService.closeDropdown(this.id);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] && !changes['data'].firstChange) {
      this.sortData();
    }
  }

  sortData() {
    this.items.sort((a, b) => {
      const aPos = a.toLowerCase().indexOf(this.inputTerm.toLowerCase());
      const bPos = b.toLowerCase().indexOf(this.inputTerm.toLowerCase());
      if (aPos === -1 && bPos === -1) {
        return a.length - b.length;
      } else if (aPos === -1) {
        return 1;
      } else if (bPos === -1) {
        return -1;
      } else {
        return aPos - bPos;
      }
    });
  }

  onSearchTermClicked(term: string) {
    this.autocompleterTermEntered.emit(term);
    this.inputTerm = '';
    this.dropdownService.closeDropdown(this.id);
  }

  // getFormattedResult(result: string): SafeHtml {
  //   const regex = new RegExp(this.inputTerm, 'gi');
  //   const formattedText = result.replace(regex, `<span style="color: ${this.highlightColor}; font-weight: bold;">$&</span>`);
  //   return this.sanitizer.bypassSecurityTrustHtml(formattedText);
  // }

  getFormattedResult(result: string): SafeHtml {
    if (!this.inputTerm || this.inputTerm.trim() === '') {
      return this.sanitizer.bypassSecurityTrustHtml(result);
    }

    const parts = this.inputTerm
      .split('*')
      .map(p => p.trim())
      .filter(p => p !== '');

    if (parts.length === 0) {
      return this.sanitizer.bypassSecurityTrustHtml(result);
    }

    const escapedParts = parts.map(part =>
      part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    );
    const regex = new RegExp(escapedParts.join('|'), 'gi');

    const highlighted = result.replace(regex, match =>
      `<span style="color: ${this.highlightColor}; font-weight: bold;">${match}</span>`
    );

    return this.sanitizer.bypassSecurityTrustHtml(highlighted);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);

    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.autocompleter')) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}


