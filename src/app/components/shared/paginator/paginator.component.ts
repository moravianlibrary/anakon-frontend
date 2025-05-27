import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';

@Component({
  selector: 'app-paginator',
  templateUrl: './paginator.component.html',
  styleUrls: ['./paginator.component.scss']
})
export class PaginatorComponent implements OnInit {

  @Input() page: number;
  @Input() batch: number;
  @Input() total: number;
  @Output() change: EventEmitter<number> = new EventEmitter<number>();

  firstPageListed: number = 1;
  lastPageListed: number = 1;

  constructor() { }

  ngOnInit(): void {

  }

  getNumberOfPages() {
    return Math.ceil(this.total / this.batch);
  }

  pagesList() {
    let pages = [];
    for (let i = (this.page - 5); i <= (this.page + 5); i++) {
      if (i > 0 && i <= this.getNumberOfPages()) {
        pages.push(i);
      }
    }
    this.firstPageListed = pages[0];
    this.lastPageListed = pages[pages.length - 1];
    return pages;
  }

  onPreviousPage() {
    if (this.hasPreviousPage()) {
      this.page = this.page - 1;
      this.change.emit(this.page);
    }
  }

  onNextPage() {
    if (this.hasNextPage()) {
      this.page = this.page + 1;
      this.change.emit(this.page);
    }
  }

  hasPreviousPage() {
    return (this.page - 1 < 1);
  }

  hasNextPage() {
    return (this.page + 1 > this.getNumberOfPages());
  }

  onChangePage(pageNumber: number) {
    this.page = pageNumber;
    this.change.emit(this.page);
  }
}
