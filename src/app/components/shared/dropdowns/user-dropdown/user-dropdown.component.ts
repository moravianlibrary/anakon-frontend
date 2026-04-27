import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';
import { LocalStorage } from '../../../../utils/local-storage.service';
import { TranslateService } from '@ngx-translate/core';
import { UserPreferencesService } from '../../../../services/user-preferences.service';

@Component({
  selector: 'app-user-dropdown',
  templateUrl: './user-dropdown.component.html',
  styleUrl: './user-dropdown.component.scss'
})
export class UserDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() email: string = '';
  @Input() name: string = '';

  @Input() btnStyleClasses: string[];
  @Input() listStyleClasses: string[];
  @Output() logOut = new EventEmitter<any>();

  isOpen: boolean = false;
  private subscription!: Subscription;
  activeIndex: number = -1;
  initials: string = '';

  currentLang: 'cs' | 'en' = 'cs';

  csvDivider = '';

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef,
    private translate: TranslateService,
    private preferencesService: UserPreferencesService
  ) { }

  ngOnInit() {
    this.initials = this.getInitials(this.name);
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
    });

    const stored = LocalStorage.getStringProperty('lang');

    const initial: 'cs' | 'en' =
      stored === 'en' ? 'en' : 'cs';

    this.currentLang = initial;
    this.translate.use(initial);

    this.csvDivider = this.preferencesService.getCsvDelimiter();
  }

  setCSVDelimiter(divider: string) {
    if (this.csvDivider === divider) return;

    this.csvDivider = divider;
    LocalStorage.setStringProperty('csv_delimiter', divider);
  }

  setLang(lang: 'cs' | 'en'): void {
    if (this.currentLang === lang) return;

    this.currentLang = lang;
    this.translate.use(lang);
    LocalStorage.setStringProperty('lang', lang);
  }

  private getInitials(name: string): string {
    if (!name) return '';

    const parts = name.trim().split(' ');
    if (parts.length === 1) {
      return parts[0].charAt(0).toUpperCase();
    } else {
      return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }
  }

  onClickLogOut(event: Event) {
    event.stopPropagation();
    this.logOut.emit();
    this.dropdownService.closeDropdown(this.id);
  }

  onToggleDropdown(event: Event) {
    event.stopPropagation();

    if (!this.isOpen) {
      this.dropdownService.openDropdown(this.id);
      this.activeIndex = -1;

      (event.target as HTMLElement).blur();

      setTimeout(() => {
        const dropdownItems = this.elementRef.nativeElement.querySelectorAll('.item');
        if (dropdownItems.length > 0) {
          this.activeIndex = -1;
        }
      }, 0);
    } else {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);

    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.dropdown')) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
