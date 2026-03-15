import { Component, HostListener, OnInit, ViewChild } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusResultComponent } from '../kramerius-result/kramerius-result.component';
import { KrameriusTranslateService } from '../../../services/kramerius-translate.service';
import { Router } from '@angular/router';
import { downloadCsv } from '../../../utils/csv-utils';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';

@Component({
  selector: 'app-kramerius-diagnostics-results',
  templateUrl: './kramerius-diagnostics-results.component.html',
  styleUrls: ['./kramerius-diagnostics-results.component.scss']
})
export class KrameriusDiagnosticsResultsComponent implements OnInit {
  @ViewChild('krameriusResultComponent', { static: false }) krameriusResultComponent: KrameriusResultComponent;
  @ViewChild('resultsScroller') vp?: CdkVirtualScrollViewport;

  modalOpen = false;
  openHeaderIndex = -1;

  itemsPerPageList = ['10', '50', '100', '200', '500', '1000', '20000'];

  constructor(
    public krameriusService: KrameriusSearchService,
    public krTranslate: KrameriusTranslateService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.krameriusService.ruleKeyItems = this.krTranslate.getRuleKeyDropdownItems();

    const keep = (t: string = '') =>
      !/\(\s*OD\s*-\s*DO\s*\)/i.test(t)
      && t.trim().toLowerCase() !== 'datum'
      && t.trim().toLowerCase() !== 'obsahuje souřadnice';

    this.krameriusService.ruleKeyAddColumnItems =
      (this.krameriusService.ruleKeyItems || [])
        .filter(it => keep(it.code || ''));
  }


  onBack() {
    this.router.navigate(['/kramerius', 'diagnostics', 'aggregations']);
  }

  onChangeResultsPage(index: number) {
    this.krameriusService.onPageChanged(index);
  }

  onAddTableField(value: any) {
    const def = this.krTranslate.getDefinition(value.itemTitle);
    const code = def?.code || '';
    this.krameriusService.addTableColumn(code);
  }

  removeColumn(code: string) { this.krameriusService.removeTableColumn(code); }

  onOpenKrameriusModal(index: number, event: any): void {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A') return;
    this.krameriusService.changeCurrentRecordByIndex(index);
    this.krameriusResultComponent.openModal();
    this.modalOpen = true;
  }
  onCloseKrameriusModal() { this.modalOpen = false; this.krameriusService.currentRecordPid = ''; }

  onChangeResult(newIndex: number) {
    this.krameriusService.changeCurrentRecordByIndex(newIndex);

    if (this.krameriusResultComponent && this.modalOpen) {
      this.krameriusResultComponent.loadMetadata(this.krameriusResultComponent.currentView);
    }

    if (this.vp) {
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

  onChangeItemsPerPage(value: string) {
    const count = Number(value.replace(/\s+/g, ''));
    this.krameriusService.itemsPerPage = count;
    this.krameriusService.page = 1;
    this.krameriusService.tableRecordsLoading = true;
    this.krameriusService.startSearchTableRecords();;
  }

  onSortClick(sortingColumn: string) {
    if (this.krameriusService.recordsTableSortingColumn === sortingColumn) {
      this.krameriusService.sortOrder = this.krameriusService.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.krameriusService.recordsTableSortingColumn = sortingColumn;
      this.krameriusService.sortOrder = 'desc';
    }
    this.krameriusService.startSearchTableRecords();;
  }

  onDownloadTableAsCSV() {
    const cols = this.krameriusService.recordsTableColumns;
    const lines: any[][] = [];

    lines.push([...cols]);

    this.krameriusService.solrDataForTable.forEach(result => {
      lines.push(cols.map(c => this.krameriusService.getCell(result, c)));
    });

    downloadCsv('Diagnostics-table.csv', lines, { bom: true });
  }

  toggleHeaderTools(idx: number, ev: MouseEvent): void {
    ev.stopPropagation();
    this.openHeaderIndex = (this.openHeaderIndex === idx) ? -1 : idx;
  }

  @HostListener('document:click', ['$event'])
  handleOutsideClick(ev: MouseEvent) {
    const el = ev.target as HTMLElement;
    if (this.openHeaderIndex !== -1 && !el.closest('.tools')) this.openHeaderIndex = -1;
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

  moveLeft(idx: number) {
    if (idx <= 0) return;
    this.krameriusService.moveTableColumn(idx, idx - 1);
    this.openHeaderIndex = idx - 1;
  }
  moveRight(idx: number) {
    if (idx >= this.krameriusService.recordsTableColumns.length - 1) return;
    this.krameriusService.moveTableColumn(idx, idx + 1);
    this.openHeaderIndex = idx + 1;
  }
  removeColumnAt(idx: number) {
    const code = this.krameriusService.recordsTableColumns[idx];
    if (!code) return;
    this.krameriusService.removeTableColumn(code);
    this.openHeaderIndex = -1;
  }
  sortBy(col: string) {
    if (this.krameriusService.recordsTableSortingColumn === col) {
      this.krameriusService.sortOrder =
        this.krameriusService.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.krameriusService.recordsTableSortingColumn = col;
      this.krameriusService.sortOrder = 'asc';
    }
    this.krameriusService.startSearchTableRecords();;
  }
}

