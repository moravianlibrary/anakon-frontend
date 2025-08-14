import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';

type PaginatorMode = 'finite' | 'infinite';

@Component({
  selector: 'app-paginator',
  templateUrl: './paginator.component.html',
  styleUrls: ['./paginator.component.scss']
})
export class PaginatorComponent implements OnInit {

  // společné vstupy
  @Input() page: number = 1;
  @Input() batch: number = 50;

  // FINITE: celkový počet záznamů
  @Input() total: number | null = null;

  // INFINITE: jestli existuje další strana (nebo už je přednačtená)
  @Input() hasMore: boolean | null = null;

  // režim
  @Input() mode: PaginatorMode = 'finite';

  @Output() change = new EventEmitter<number>();

  // pouze pro FINITE režim (kvůli ellipsis)
  firstPageListed: number = 1;
  lastPageListed: number = 1;

  ngOnInit(): void { }

  // --- společné ---
  onPrev(): void {
    if (!this.canPrev()) return;
    this.page--;
    this.change.emit(this.page);
  }
  onNext(): void {
    if (!this.canNext()) return;
    this.page++;
    this.change.emit(this.page);
  }
  canPrev(): boolean {
    if (this.mode === 'finite') return this.page > 1;
    // infinite: lze zpět, pokud je aktuální stránka > 1 (už jsme něco načetli)
    return this.page > 1;
  }
  canNext(): boolean {
    if (this.mode === 'finite') {
      return this.page < this.getNumberOfPages();
    }
    // infinite: řídí parent přes [hasMore]
    return !!this.hasMore;
  }

  // --- FINITE only helpers (ellipsis, okraje) ---
  getNumberOfPages(): number {
    if (!this.total || this.total <= 0) return 1;
    return Math.ceil(this.total / this.batch);
  }

  finiteIsVisible(): boolean {
    return this.getNumberOfPages() > 1;
  }

  // zobrazíme [page-1, page, page+1] s first/last a ellipsis
  pagesList(): number[] {
    const pages: number[] = [];
    const last = this.getNumberOfPages();

    for (let i = this.page - 1; i <= this.page + 1; i++) {
      if (i >= 1 && i <= last) pages.push(i);
    }

    this.firstPageListed = pages[0];
    this.lastPageListed = pages[pages.length - 1];
    return pages;
  }

  onChangePage(p: number) {
    if (p < 1 || p > this.getNumberOfPages() || p === this.page) return;
    this.page = p;
    this.change.emit(this.page);
  }


}
