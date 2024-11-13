import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { DropdownService } from '../../../../services/dropdown.service';
import { MARCSearchDataField, MARCSearchSubfield } from '../../../../models/marc-search.model';
import { MARCQuery } from '../../../../models/marc-query.model';

@Component({
  selector: 'app-marc-query-dropdown',
  templateUrl: './marc-query-dropdown.component.html',
  styleUrl: './marc-query-dropdown.component.scss'
})
export class MarcQueryDropdownComponent implements OnInit, OnDestroy {
  @Input() id!: string;
  @Input() title: string = '';
  @Input() items: MARCQuery[] = [];
  @Input() showDefaultIcon: boolean = false;
  @Input() changeTitle: boolean = false;
  @Input() alignRight: boolean = false;
  @Input() styleClass: string;
  @Output() selectionChange = new EventEmitter<any>();

  @ViewChild('dropdownBtn') dropdownBtn: ElementRef;

  isOpen: boolean = false;
  private subscription!: Subscription;
  activeIndex: number = -1;

  constructor(
    private dropdownService: DropdownService,
    private elementRef: ElementRef) { }

  ngOnInit() {
    this.subscription = this.dropdownService.registerDropdown(this.id).subscribe((state) => {
      console.log(state);

      this.isOpen = state;
    });
  }

  toggleDropdown(event: Event) {
    event.stopPropagation();

    if (!this.isOpen) {
      this.activeIndex = -1;
      this.dropdownService.openDropdown(this.id);

      (event.target as HTMLElement).blur();

      setTimeout(() => {
        const dropdownItems = this.elementRef.nativeElement.querySelectorAll('.item');
        if (dropdownItems.length > 0) {
          (dropdownItems[0] as HTMLElement).focus();
          this.activeIndex = -1;
        }
      }, 0);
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
    this.activeIndex = -1;
    this.dropdownService.closeDropdown(this.id);
  }

  selectSubfield(item: MARCSearchDataField, subfield: MARCSearchSubfield, event: Event) {
    event.stopPropagation();

    this.selectionChange.emit({ item, subfield });

    if (this.changeTitle) {
      this.title = subfield.name;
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

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isOpen) {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'ArrowDown') {
        this.moveDown();
      } else if (event.key === 'ArrowUp') {
        this.moveUp();
      } else if (event.key === 'Enter' && this.activeIndex > -1) {
        this.selectItemByIndex(this.activeIndex, event);
      }
    }
  }

  private moveDown() {
    if (this.activeIndex < this.items.length - 1) {
      this.activeIndex++;
    } else {
      this.activeIndex = 0;
    }

  }

  private moveUp() {
    if (this.activeIndex > 0) {
      this.activeIndex--;
    } else {
      this.activeIndex = this.items.length - 1;
    }
  }

  selectItemByIndex(index: number, event: Event) {
    const item = this.items[index];
    this.selectItem(item, event);
  }


  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
