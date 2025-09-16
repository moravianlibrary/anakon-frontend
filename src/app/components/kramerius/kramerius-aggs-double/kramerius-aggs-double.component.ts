import { AfterViewInit, Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { DropdownService } from '../../../services/dropdown.service';

@Component({
  selector: 'app-kramerius-aggs-double',
  templateUrl: './kramerius-aggs-double.component.html',
  styleUrl: './kramerius-aggs-double.component.scss'
})
export class KrameriusAggsDoubleComponent implements OnInit, AfterViewInit {

  tableScrolled = false;
  @ViewChild('sc', { static: false })
  private sc!: ElementRef<HTMLDivElement>;

  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'desc';
  sortColumnKey: string = '';

  hiddenColumns: string[] = [];
  hideZeroColumns: boolean = false;
  readonly TOTAL_KEY = '__TOTAL__';
  readonly TOTAL_LABEL = 'Celkem';

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService) { }

  ngOnInit(): void {

  }

  ngAfterViewInit(): void {
    this.sc.nativeElement.addEventListener('scroll', () => {
      this.tableScrolled = this.sc.nativeElement.scrollLeft > 0;
    });
  }

  labelFor(v: string): string {
    return v === this.TOTAL_KEY ? this.TOTAL_LABEL : this.escapeSolrQuery(v);
  }

  onBackToSearch() {
    this.krameriusService.setVisibleView('search');
    this.krameriusService.query = this.krameriusService.searchedQuery;
  }

  onChangeColumns(filterName: string): void {
    if (filterName === this.krameriusService.colsFacetName) {
      filterName = '';
    }
    this.krameriusService.changeColumns(filterName);
  }

  onRemoveColumn(column: string): void {
    const index = this.krameriusService.colsFacetValues.indexOf(column);

    if (index > -1) {
      this.krameriusService.colsFacetValues.splice(index, 1);
    }
  }

  escapeSolrQuery(value: unknown): string {
    const v = (value ?? '').toString();
    if (v === '') return '""'; // prázdný řetězec
    const escaped = v.replace(/([+\-!(){}\[\]^"~*?:\\/]|&&|\|\|)/g, '\\$1');
    return /\s/.test(v) ? `"${escaped}"` : escaped;
  }


  openRecordsDouble(colKey: string, rowKey: string): void {
    const totalKey = '__TOTAL__';

    this.krameriusService.recordsLibrary = this.krameriusService.doubleAggsLibrary;

    // Aplikuj řádkový filtr jen pokud máme skutečné pole řádků a neklikli jsme na "Celkem"
    if (this.krameriusService.rowsFacetName && rowKey !== totalKey) {
      this.krameriusService.doubleAggRowFilter = {
        filterName: this.krameriusService.rowsFacetName,
        filterValue: this.escapeSolrQuery(rowKey)
      };
    } else {
      this.krameriusService.doubleAggRowFilter = null;
    }

    // Aplikuj sloupcový filtr jen pokud máme skutečné pole sloupců a neklikli jsme na "Celkem"
    if (this.krameriusService.colsFacetName && colKey !== totalKey) {
      this.krameriusService.doubleAggColFilter = {
        filterName: this.krameriusService.colsFacetName,
        filterValue: this.escapeSolrQuery(colKey)
      };
    } else {
      this.krameriusService.doubleAggColFilter = null;
    }

    this.krameriusService.page = 1;
    this.krameriusService.setVisibleView('records');
    this.krameriusService.startSearchTableRecords();
  }




  onChangeRows(filterName: string): void {
    if (filterName === this.krameriusService.rowsFacetName) {
      filterName = '';
    }
    this.krameriusService.changeRows(filterName);
  }

  onToggleZeroColumns(): void {
    this.hideZeroColumns = !this.hideZeroColumns;
    if (!this.hideZeroColumns) {
      this.hiddenColumns = [];
    }

    else {
      const columnsToHide: string[] = [];

      this.krameriusService.colsFacetValues.forEach((column) => {
        const isAllZero = this.krameriusService.selectedLibrariesData.every(
          (library) => (library.aggregations?.[this.krameriusService.colsFacetName]?.[column] || 0) === 0
        );
        if (isAllZero) {
          columnsToHide.push(column);
        }
      });

      this.hiddenColumns = columnsToHide;
    }
  }

  isColumnHidden(column: string): boolean {
    return this.hiddenColumns.includes(column);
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
    const visibleCols = colsAll.filter(c => !this.isColumnHidden(c)); // podporuje skryté sloupce
    const rows = this.krameriusService.rowsFacetValues ?? [];
    const data = this.krameriusService.doubleAggsData ?? {};

    const lines: string[] = [];

    // hlavička
    const headerFirst = this.krameriusService.rowsFacetName || '';
    lines.push([headerFirst, ...visibleCols].map(v => this.csvCell(v)).join(','));

    // data
    for (const r of rows) {
      const vals = visibleCols.map(c => Number(data?.[r]?.[c] ?? 0));
      lines.push([r, ...vals].map(v => this.csvCell(v)).join(','));
    }

    // název souboru: knihovna + timestamp
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const libCode =
      this.krameriusService.doubleAggsLibrary?.code ||
      this.krameriusService.query?.libraryCode ||
      'library';
    const filename = `kramerius_double-aggs_${libCode}_${ts}.csv`;

    // uložení (s BOM kvůli Excelu)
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
