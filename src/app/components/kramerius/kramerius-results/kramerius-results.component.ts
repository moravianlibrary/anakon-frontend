import { AfterViewInit, Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { ActiveFilter } from '../../../models/kramerius-active-filter.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusResultComponent } from '../kramerius-result/kramerius-result.component';
import { KrameriusTranslateService } from '../../../services/kramerius-translate.service';
import { downloadCsv } from '../../../utils/csv-utils';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-kramerius-results',
  templateUrl: './kramerius-results.component.html',
  styleUrls: ['./kramerius-results.component.scss']
})
export class KrameriusResultsComponent implements AfterViewInit {

  @ViewChild('krameriusResultComponent', { static: false }) krameriusResultComponent: KrameriusResultComponent;

  modalOpen = false;
  openHeaderIndex = -1;

  itemsPerPageList = [
    '10',
    '50',
    '100',
    '200',
    '500',
    '1000',
    '5000',
    '10000',
    '20000'
  ];

  trackByPid = (_: number, row: any) => row?.pid ?? row?.id ?? _;

  private destroy$ = new Subject<void>();
  private syncInited = false;

  private vp?: CdkVirtualScrollViewport;
  private headerInnerEl?: HTMLElement;

  @ViewChild('resultsScroller')
  set resultsScroller(v: CdkVirtualScrollViewport | undefined) {
    this.vp = v;
    queueMicrotask(() => this.tryInitHorizontalSync());
  }

  @ViewChild('resultsHeaderInner', { read: ElementRef })
  set resultsHeaderInner(v: ElementRef<HTMLElement> | undefined) {
    this.headerInnerEl = v?.nativeElement;
    queueMicrotask(() => this.tryInitHorizontalSync());
  }


  openCol = '';
  toolsPos = { left: 0, top: 0 };
  private lastHeaderThEl: HTMLElement | null = null;

  toggleToolsOverlay(idx: number, col: string, ev: MouseEvent): void {
    ev.stopPropagation();

    const th = ev.currentTarget as HTMLElement;

    if (this.openHeaderIndex === idx) {
      this.openHeaderIndex = -1;
      this.openCol = '';
      this.lastHeaderThEl = null;
      return;
    }

    this.openHeaderIndex = idx;
    this.openCol = col;
    this.lastHeaderThEl = th;

    this.positionToolsOverlay();
  }

  private positionToolsOverlay(): void {
    if (!this.lastHeaderThEl) return;

    const r = this.lastHeaderThEl.getBoundingClientRect();
    const gap = 8;

    this.toolsPos = {
      left: Math.round(r.left + r.width / 2),
      top: Math.round(r.top - gap)
    };
  }

  constructor(public krameriusService: KrameriusSearchService, public krTranslate: KrameriusTranslateService) { }


  ngAfterViewInit(): void {
    this.tryInitHorizontalSync();
    setTimeout(() => this.tryInitHorizontalSync(), 0);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private tryInitHorizontalSync(): void {
    if (this.krameriusService.showGridView) {
      this.syncInited = false;
      return;
    }

    const vp = this.vp;
    const headerInner = this.headerInnerEl;
    if (!vp || !headerInner) return;

    const scrollerEl = vp.elementRef.nativeElement as HTMLElement;

    const sync = () => {
      headerInner.scrollLeft = scrollerEl.scrollLeft;
      const sbw = scrollerEl.offsetWidth - scrollerEl.clientWidth;
      const wrapper = headerInner.closest('.results-table-wrapper') as HTMLElement | null;
      if (wrapper) wrapper.style.setProperty('--sbw', `${Math.max(0, sbw)}px`);
    };

    sync();

    if (!this.syncInited) {
      this.syncInited = true;

      vp.elementScrolled()
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => sync());
    }

    requestAnimationFrame(() => {
      vp.checkViewportSize();
      sync();
    });
  }


  onViewChange(view: 'grid' | 'table') {
    this.krameriusService.onViewChange(view);
    this.syncInited = false;
    requestAnimationFrame(() => this.tryInitHorizontalSync());
    setTimeout(() => this.tryInitHorizontalSync(), 0);
  }



  onThumbError(ev: Event) {
    const img = ev.target as HTMLImageElement;
    img.src = '';
  }

  checkTextOverflow(element: HTMLElement): boolean {
    if (!element) return false;
    return element.scrollWidth > element.clientWidth;
  }

  onBack() {
    this.krameriusService.setVisibleView(this.krameriusService.previousView);
    if (this.krameriusService.visibleView === 'search') {
      this.krameriusService.query = this.krameriusService.searchedQuery;
      this.krameriusService.resetResults();
    }
  }

  onChangeResultsPage(index: number) {
    this.krameriusService.onPageChanged(index);
  }

  onAddTableField(value: any) {
    this.krameriusService.addTableColumn(value.code);
    requestAnimationFrame(() => this.tryInitHorizontalSync());
  }

  onOpenKrameriusModal(index: number, event: any): void {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A') return;
    this.krameriusService.changeCurrentRecordByIndex(index);
    this.krameriusResultComponent.openModal();
    this.modalOpen = true;
  }

  onCloseKrameriusModal() {
    this.modalOpen = false;
    this.krameriusService.currentRecordPid = '';
  }

  onChangeItemsPerPage(value: string) {
    const count = Number(value.replace(/\s+/g, ''));
    this.krameriusService.itemsPerPage = count;
    this.krameriusService.page = 1;
    this.krameriusService.tableRecordsLoading = true;
    let filters: ActiveFilter[] = [];
    this.krameriusService.startSearchTableRecords();
    requestAnimationFrame(() => this.tryInitHorizontalSync());
  }

  onDownloadTableAsCSV() {
    const cols = this.krameriusService.recordsTableColumns;
    const lines: any[][] = [];
    lines.push([...cols]);
    this.krameriusService.solrDataForTable.forEach(result => {
      lines.push(cols.map(c => this.krameriusService.getCell(result, c)));
    });
    downloadCsv('Kramerius-table.csv', lines, { bom: true });
  }

  toggleHeaderTools(idx: number, ev: MouseEvent): void {
    ev.stopPropagation();
    this.openHeaderIndex = (this.openHeaderIndex === idx) ? -1 : idx;
  }



  @HostListener('document:click', ['$event'])
  handleOutsideClick(ev: MouseEvent) {
    const el = ev.target as HTMLElement;
    if (this.openHeaderIndex !== -1 && !el.closest('.tools-overlay')) {
      this.openHeaderIndex = -1;
      this.openCol = '';
      this.lastHeaderThEl = null;
    }
  }

  @HostListener('window:resize')
  onResize() {
    this.tryInitHorizontalSync();
    if (this.openHeaderIndex !== -1) this.positionToolsOverlay();
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    if (this.openHeaderIndex !== -1) this.positionToolsOverlay();
  }


  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvents(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    if (target.tagName === 'INPUT') return;

    if (this.modalOpen) {
      const isPrev = event.key === 'ArrowUp' || event.key === 'ArrowLeft';
      const isNext = event.key === 'ArrowDown' || event.key === 'ArrowRight';

      if (isPrev || isNext) {
        event.preventDefault();
        this.navigateResults(isPrev ? -1 : 1);
      }
    }
  }

  private navigateResults(direction: number) {
    const currentPid = this.krameriusService.currentRecordPid;
    const currentIndex = this.krameriusService.solrDataForTable.findIndex(r => r.pid === currentPid);

    if (currentIndex === -1) return;

    const newIndex = currentIndex + direction;

    if (newIndex >= 0 && newIndex < this.krameriusService.solrDataForTable.length) {
      this.onChangeResult(newIndex);
    }
  }

  onChangeResult(newIndex: number) {
    this.krameriusService.changeCurrentRecordByIndex(newIndex);

    if (this.krameriusResultComponent && this.modalOpen) {
      this.krameriusResultComponent.loadMetadata(this.krameriusResultComponent.currentView);
    }

    if (this.vp && !this.krameriusService.showGridView) {
      const itemSize = 40;
      const itemTop = newIndex * itemSize;
      const itemBottom = itemTop + itemSize;

      const scrollTop = this.vp.measureScrollOffset('top');
      const viewportHeight = this.vp.getViewportSize();
      const scrollBottom = scrollTop + viewportHeight;

      if (itemTop < scrollTop) {
        this.vp.scrollToOffset(itemTop, 'smooth');
      } else if (itemBottom > scrollBottom) {
        this.vp.scrollToOffset(itemBottom - viewportHeight, 'smooth');
      }
    }
  }


  moveLeft(idx: number) {
    if (idx <= 0) return;
    this.krameriusService.moveTableColumn(idx, idx - 1);
    this.openHeaderIndex = idx - 1;
    requestAnimationFrame(() => this.tryInitHorizontalSync());
  }

  moveRight(idx: number) {
    const cols = this.krameriusService.recordsTableColumns;
    if (idx >= cols.length - 1) return;
    this.krameriusService.moveTableColumn(idx, idx + 1);
    this.openHeaderIndex = idx + 1;
    requestAnimationFrame(() => this.tryInitHorizontalSync());
  }

  removeColumnAt(idx: number) {
    const code = this.krameriusService.recordsTableColumns[idx];
    if (!code) return;
    this.krameriusService.removeTableColumn(code);
    this.openHeaderIndex = -1;
    requestAnimationFrame(() => this.tryInitHorizontalSync());
  }

  sortBy(col: string) {
    if (this.krameriusService.recordsTableSortingColumn === col) {
      this.krameriusService.sortOrder =
        this.krameriusService.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.krameriusService.recordsTableSortingColumn = col;
      this.krameriusService.sortOrder = 'asc';
    }
    this.krameriusService.startSearchTableRecords();
    requestAnimationFrame(() => this.tryInitHorizontalSync());
  }



}
