import { AfterViewInit, Component, ElementRef, ViewChild } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { DropdownService } from '../../../services/dropdown.service';
import { TranslateService } from '@ngx-translate/core';
import { KrameriusTranslateService } from '../../../services/kramerius-translate.service';

@Component({
  selector: 'app-kramerius-aggs-double',
  templateUrl: './kramerius-aggs-double.component.html',
  styleUrl: './kramerius-aggs-double.component.scss'
})
export class KrameriusAggsDoubleComponent implements AfterViewInit {

  tableScrolled = false;
  @ViewChild('sc', { static: false })
  private sc!: ElementRef<HTMLDivElement>;

  sortColumn: string | null = null;
  sortDirection: 'asc' | 'desc' = 'desc';
  sortColumnKey: string = '';

  hiddenColumns: string[] = [];
  hideZeroColumns: boolean = false;
  readonly TOTAL_KEY = '__TOTAL__';

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService,
    public translate: TranslateService,
    public krTranslate: KrameriusTranslateService
  ) { }


  ngAfterViewInit(): void {
    this.sc.nativeElement.addEventListener('scroll', () => {
      this.tableScrolled = this.sc.nativeElement.scrollLeft > 0;
    });
  }

  labelFor(v: string): string {
    if (v === this.TOTAL_KEY) {
      return this.translate.instant('krameriusAggs.total_label');
    }
    return v;
  }


  onBackToSearch() {
    this.krameriusService.setVisibleView('search');
    this.krameriusService.query = this.krameriusService.searchedQuery;
    this.krameriusService.resetResults();
  }

  openRecordsDouble(colKey: string, rowKey: string): void {
    const totalKey = '__TOTAL__';

    this.krameriusService.recordsLibrary = this.krameriusService.doubleAggsLibrary;

    if (this.krameriusService.rowsFacetName && rowKey !== totalKey) {
      this.krameriusService.doubleAggRowFilter = {
        filterName: this.krameriusService.rowsFacetName,
        filterValue: rowKey
      };
    } else {
      this.krameriusService.doubleAggRowFilter = null;
    }

    if (this.krameriusService.colsFacetName && colKey !== totalKey) {
      this.krameriusService.doubleAggColFilter = {
        filterName: this.krameriusService.colsFacetName,
        filterValue: colKey
      };
    } else {
      this.krameriusService.doubleAggColFilter = null;
    }

    this.krameriusService.page = 1;
    this.krameriusService.setVisibleView('records');
    this.krameriusService.startSearchTableRecords();;
  }

  sort(col: string) {
    if (this.sortColumn === col) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = col;
      this.sortDirection = 'desc';
    }
    this.sortTable();
  }

  private sortTable() {
    if (!this.sortColumn) return;

    const factor = this.sortDirection === 'asc' ? 1 : -1;
    const colKey = this.sortColumn;

    this.krameriusService.rowsFacetValues.sort((a, b) => {
      const vA = this.krameriusService.doubleAggsData[a]?.[colKey] ?? 0;
      const vB = this.krameriusService.doubleAggsData[b]?.[colKey] ?? 0;
      return (vA - vB) * factor;
    });
  }

  onHScroll(el: HTMLElement): void {
    this.tableScrolled = el.scrollLeft > 0;
  }

  private csvCell(v: unknown): string {
    const s = String(v ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  }

  onDownloadTableAsCSV(): void {
    const colsAll = this.krameriusService.colsFacetValues ?? [];
    const rows = this.krameriusService.rowsFacetValues ?? [];
    const data = this.krameriusService.doubleAggsData ?? {};

    const lines: string[] = [];

    const headerFirst = this.translate.instant('krameriusAggs.csv_header_value');
    lines.push([headerFirst, ...colsAll].map(v => this.csvCell(v)).join(','));

    for (const r of rows) {
      const vals = colsAll.map(c => Number(data?.[r]?.[c] ?? 0));
      lines.push([r, ...vals].map(v => this.csvCell(v)).join(','));
    }

    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const libCode =
      this.krameriusService.doubleAggsLibrary?.code ||
      this.krameriusService.query?.libraryCode ||
      'library';
    const filename = `kramerius_double-aggs_${libCode}_${ts}.csv`;

    const csv = '\uFEFF' + lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

}
