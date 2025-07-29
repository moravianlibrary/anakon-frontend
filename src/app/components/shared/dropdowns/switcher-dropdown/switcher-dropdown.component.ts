import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { DropdownService } from '../../../../services/dropdown.service';
import { Subscription, filter } from 'rxjs';

@Component({
  selector: 'app-switcher-dropdown',
  templateUrl: './switcher-dropdown.component.html',
  styleUrl: './switcher-dropdown.component.scss'
})
export class SwitcherDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Output() switched = new EventEmitter<string>();
  @ViewChild('switcherBtn') switcherBtn: ElementRef;

  dropdownOpen: boolean = false;
  currentLabel: string = 'MARC Scanner';
  private subscription!: Subscription;

  constructor(
    private router: Router,
    private dropdownService: DropdownService,
    private elementRef: ElementRef
  ) {

  }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe(state => {
      this.dropdownOpen = state;
    });

    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        const path = this.router.url;
        this.currentLabel = path.includes('kramerius') ? 'Kramerius' : 'MARC Scanner';
      });
  }

  toggleDropdown(event: Event) {
    event.stopPropagation();
    if (!this.dropdownOpen) {
      this.dropdownService.openDropdown(this.id);
    } else {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  navigateTo(path: string) {
    const fullPath = path === '/kramerius' ? '/kramerius/search' : '/marc/search';
    this.router.navigate([fullPath]);
    this.currentLabel = fullPath.includes('kramerius') ? 'Kramerius' : 'MARC Scanner';
    setTimeout(() => {
      this.dropdownService.closeDropdown(this.id);
    }, 0);
    this.switched.emit(fullPath);
  }


  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);
    if (!clickedInside && this.dropdownOpen) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
