import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';
import { MARCSearchDataField, MARCSearchSubfield } from '../../../../models/marc-search.model';
import { MARCQuery } from '../../../../models/marc-query.model';

@Component({
  selector: 'app-dropdown',
  templateUrl: './dropdown.component.html',
  styleUrl: './dropdown.component.scss'
})
export class DropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() title: string = '';
  @Input() icon: string = '';
  @Input() showIcon: boolean = false;
  @Input() items: string[] = [];
  @Input() positiveItems: string[] = [];
  @Input() negativeItems: string[] = [];
  @Input() isComparisonDropdown: boolean = false;
  @Input() showDefaultIcon: boolean = false;
  @Input() changeTitle: boolean = false;
  @Input() dualColumns: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string;
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  isOpen: boolean = false;
  private subscription!: Subscription;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      this.isOpen = state;
    });
  }

  toggleDropdown(event: Event) {
    event.stopPropagation();

    if (!this.isOpen) {
      this.dropdownService.openDropdown(this.id);
    } else {
      this.dropdownService.closeDropdown(this.id);
    }
  }

  selectItem(item: any, event: Event) {
    event.stopPropagation();

    this.selectionChange.emit(item);
    if (this.changeTitle) {
      this.title = item;
    }
    this.dropdownService.closeDropdown(this.id);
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
