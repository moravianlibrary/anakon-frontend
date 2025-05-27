import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';

@Component({
  selector: 'app-date-dropdown',
  templateUrl: './date-dropdown.component.html',
  styleUrls: ['./date-dropdown.component.scss']
})
export class DateDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() title: string = '';
  @Input() icon: string = '';
  @Input() showIcon: boolean = false;
  @Input() showDefaultIcon: boolean = true;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string = '';
  @Input() buttonStyleClass: string = '';
  @Output() dateRangeChange = new EventEmitter<{ from: number | null, to: number | null }>();

  isOpen: boolean = false;
  private subscription!: Subscription;

  fromYear: number | null = null;
  toYear: number | null = null;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef
  ) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
    });
  }

  onToggleDropdown(event: Event) {
    event.stopPropagation();

    if (!this.isOpen) {
      this.dropdownService.openDropdown(this.id);
    } else {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  onApplyDateRange() {
    this.dateRangeChange.emit({ from: this.fromYear, to: this.toYear });
    this.dropdownService.closeDropdown(this.id);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);

    if (!clickedInside && this.isOpen) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}