import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';
import { MARCSearchDataField, MARCSearchSubfield } from '../../../../models/marc-search.model';

@Component({
  selector: 'app-add-field-dropdown',
  templateUrl: './add-field-dropdown.component.html',
  styleUrl: './add-field-dropdown.component.scss'
})
export class AddFieldDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() icon: string = '';
  @Input() showIcon: boolean = false;
  @Input() items: string[] = [];
  @Input() openOnHover: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string;
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  isOpen: boolean = false;
  isHovered: boolean = false;
  private subscription!: Subscription;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
    });
  }

  selectItem(item: any, event: Event) {
    event.stopPropagation();

    this.selectionChange.emit(item);
    this.dropdownService.closeDropdown(this.id);
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const clickedInside = this.elementRef.nativeElement.contains(event.target);

    if (!clickedInside && this.isOpen && !(event.target as HTMLElement).closest('.dropdown')) {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  @HostListener('mouseenter', ['$event'])
  onMouseEnter(event: Event) {
    if (this.openOnHover) {
      this.isOpen = true;
      this.isHovered = true;
    }
  }

  @HostListener('mouseleave', ['$event'])
  onMouseLeave(event: Event) {
    if (this.openOnHover) {
      this.isHovered = false;
      setTimeout(() => {
        if (!this.isHovered) {
          this.isOpen = false;
        }
      }, 0);
    }
  }

  @HostListener('document:mouseenter', ['$event'])
  onDropdownMouseEnter(event: Event) {
    const hoveredInside = this.elementRef.nativeElement.contains(event.target);
    if (hoveredInside) {
      this.isHovered = true;
    }
  }

  @HostListener('document:mouseleave', ['$event'])
  onDropdownMouseLeave(event: Event) {
    const leftInside = this.elementRef.nativeElement.contains(event.target);
    if (leftInside) {
      this.isHovered = false;
      setTimeout(() => {
        if (!this.isHovered) {
          this.isOpen = false;
        }
      }, 0);
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
