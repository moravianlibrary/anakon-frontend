import { AfterViewInit, Component, HostListener, ViewChild } from '@angular/core';
import { ActiveFilter } from '../../../models/kramerius-active-filter.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusResultComponent } from '../kramerius-result/kramerius-result.component';
import { KrameriusTranslateService } from '../../../services/kramerius-translate.service';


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


  constructor(public krameriusService: KrameriusSearchService, public krTranslate: KrameriusTranslateService) { }

  ngAfterViewInit() {
    const el = document.querySelector('.scroll-container') as HTMLElement;
    if (!el) return;

    const scrollbarWidth = el.offsetWidth - el.clientWidth;
    document.documentElement.style.setProperty('--sbw', `${scrollbarWidth}px`);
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
    const def = this.krTranslate.getDefinition(value.itemTitle);
    const code = def?.code || value.itemTitle || '';
    this.krameriusService.addTableColumn(code);
  }

  onOpenKrameriusModal(index: number, event: any): void {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A') {
      return;
    }
    this.krameriusService.changeCurrentRecordByIndex(index);
    this.krameriusResultComponent.openModal();
    this.modalOpen = true;
  }

  onCloseKrameriusModal() {
    this.modalOpen = false;
    this.krameriusService.currentRecordPid = '';
  }

  onChangeResult(newIndex: number) {
    this.krameriusService.changeCurrentRecordByIndex(newIndex);
  }

  onChangeItemsPerPage(value: string) {
    const count = Number(value.replace(/\s+/g, ''));
    this.krameriusService.itemsPerPage = count;
    this.krameriusService.page = 1;
    this.krameriusService.tableRecordsLoading = true;
    let filters: ActiveFilter[] = [];

    this.krameriusService.startSearchTableRecords();
  }

  onSortClick(sortingColumn: string) {
    if (this.krameriusService.recordsTableSortingColumn === sortingColumn) {
      this.krameriusService.sortOrder = this.krameriusService.sortOrder === 'asc' ? 'desc' : 'asc';
    }

    else {
      this.krameriusService.recordsTableSortingColumn = sortingColumn;
      this.krameriusService.sortOrder = 'desc';
    }

    this.krameriusService.startSearchTableRecords();
  }

  private escapeCSV(value: any): string {
    const str = String(value ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  }

  onDownloadTableAsCSV() {
    const cols = this.krameriusService.recordsTableColumns;
    const rows: string[] = [cols.join(',')];

    this.krameriusService.solrDataForTable.forEach(result => {
      rows.push(cols.map(c => this.escapeCSV(this.krameriusService.getCell(result, c))).join(','));
    });

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'results.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  toggleHeaderTools(idx: number, ev: MouseEvent): void {
    ev.stopPropagation();
    this.openHeaderIndex = (this.openHeaderIndex === idx) ? -1 : idx;
  }

  @HostListener('document:click', ['$event'])
  handleOutsideClick(ev: MouseEvent) {
    const el = ev.target as HTMLElement;
    // zavři tools, pokud klik nebyl do samotné lišty
    if (this.openHeaderIndex !== -1 && !el.closest('.tools')) {
      this.openHeaderIndex = -1;
    }
  }

  /** posun vlevo podle indexu */
  moveLeft(idx: number) {
    if (idx <= 0) return;
    const cols = this.krameriusService.recordsTableColumns;
    this.krameriusService.moveTableColumn(idx, idx - 1);
    this.openHeaderIndex = idx - 1;
  }

  /** posun vpravo podle indexu */
  moveRight(idx: number) {
    const cols = this.krameriusService.recordsTableColumns;
    if (idx >= cols.length - 1) return;
    this.krameriusService.moveTableColumn(idx, idx + 1);
    this.openHeaderIndex = idx + 1;
  }

  /** odebrat sloupec podle indexu */
  removeColumnAt(idx: number) {
    const code = this.krameriusService.recordsTableColumns[idx];
    if (!code) return;
    this.krameriusService.removeTableColumn(code);
    this.openHeaderIndex = -1;
  }

  /** řazení – přepínač asc/desc na daný sloupec */
  sortBy(col: string) {
    if (this.krameriusService.recordsTableSortingColumn === col) {
      this.krameriusService.sortOrder =
        this.krameriusService.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.krameriusService.recordsTableSortingColumn = col;
      this.krameriusService.sortOrder = 'asc';
    }
    this.krameriusService.startSearchTableRecords();
  }


}