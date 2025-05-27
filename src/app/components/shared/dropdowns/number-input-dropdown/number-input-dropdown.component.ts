import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';

@Component({
  selector: 'app-number-input-dropdown',
  templateUrl: './number-input-dropdown.component.html',
  styleUrl: './number-input-dropdown.component.scss'
})
export class NumberInputDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() title: string = '';
  @Input() icon: string = '';
  @Input() showIcon: boolean = false;
  @Input() showDefaultIcon: boolean = true;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string = '';
  @Input() buttonStyleClass: string = '';
  @Output() selectionChange = new EventEmitter<any>();


  isOpen: boolean = false;
  private subscription!: Subscription;

  numberInput: number | null = null;
  offsetInput: number = 1;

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

  onApplyNumber() {
    this.selectionChange.emit({ offset: this.offsetInput - 1, count: this.numberInput });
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