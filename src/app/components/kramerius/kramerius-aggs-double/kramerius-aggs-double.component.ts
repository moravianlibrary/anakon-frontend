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


  public readonly TOTAL_KEY = '__TOTAL__';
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

  get hasRowsFacet(): boolean { return !!this.krameriusService.rowsFacetName; }
  get hasColsFacet(): boolean { return !!this.krameriusService.colsFacetName; }

  private deriveFacetValuesFromLibraries(facetName: string): string[] {
    const set = new Set<string>();
    for (const lib of this.krameriusService.selectedLibrariesData ?? []) {
      const agg = lib?.aggregations?.[facetName];
      if (agg && typeof agg === 'object') {
        for (const key of Object.keys(agg)) {
          // přidej jen klíče, které dávají smysl (ne null/undefined)
          if (agg[key] !== undefined && agg[key] !== null) set.add(key);
        }
      }
    }
    // abecedně; případně si sem dej vlastní pořadí/třídění
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  effectiveRowsFacetValues(): string[] {
    const rows = this.krameriusService.rowsFacetValues ?? [];
    if (this.hasRowsFacet) {
      if (rows.length) return rows;
      const derived = this.deriveFacetValuesFromLibraries(this.krameriusService.rowsFacetName!);
      if (derived.length) return derived;
      return [this.TOTAL_KEY]; // úplný fallback
    }
    return [this.TOTAL_KEY];
  }

  effectiveColsFacetValues(): string[] {
    const cols = this.krameriusService.colsFacetValues ?? [];
    if (this.hasColsFacet) {
      if (cols.length) return cols;
      const derived = this.deriveFacetValuesFromLibraries(this.krameriusService.colsFacetName!);
      if (derived.length) return derived;
      return [this.TOTAL_KEY];
    }
    return [this.TOTAL_KEY];
  }


  getCellValue(rowKey: string, colKey: string): number {
    // 2D režim – obě osy vybrané
    if (this.hasRowsFacet && this.hasColsFacet) {
      return Number(this.krameriusService.doubleAggsData?.[rowKey]?.[colKey] ?? 0);
    }

    // 1D režimy:
    if (this.hasRowsFacet && !this.hasColsFacet) {
      // jen řádky → sloupec je TOTAL → čti jedno-dimenzní agregaci pro řádek
      if (colKey !== this.TOTAL_KEY) return 0;
      return this.singleAggTotalForFacet(this.krameriusService.rowsFacetName!, rowKey);
    }

    if (!this.hasRowsFacet && this.hasColsFacet) {
      // jen sloupce → řádek je TOTAL → čti jedno-dimenzní agregaci pro sloupec
      if (rowKey !== this.TOTAL_KEY) return 0;
      return this.singleAggTotalForFacet(this.krameriusService.colsFacetName!, colKey);
    }

    // ani jedna osa není vybraná → globální celkem (součet všech)
    // vezmeme součet všech agregací (pokud máš lepší zdroj, klidně uprav)
    return this.globalTotalFallback();
  }

  private singleAggTotalForFacet(facetName: string, value: string): number {
    let sum = 0;
    for (const lib of this.krameriusService.selectedLibrariesData ?? []) {
      const v = lib?.aggregations?.[facetName]?.[value];
      sum += Number(v ?? 0);
    }
    return sum;
  }

  openRecordsSmart(colKey: string, rowKey: string): void {
    this.krameriusService.recordsLibrary = this.krameriusService.doubleAggsLibrary;
    this.krameriusService.doubleAggRowFilter = undefined as any;
    this.krameriusService.doubleAggColFilter = undefined as any;

    if (this.hasRowsFacet && this.hasColsFacet) {
      this.krameriusService.doubleAggRowFilter = {
        filterName: this.krameriusService.rowsFacetName, filterValue: this.escapeSolrQuery(rowKey)
      };
      this.krameriusService.doubleAggColFilter = {
        filterName: this.krameriusService.colsFacetName, filterValue: this.escapeSolrQuery(colKey)
      };
    } else if (this.hasRowsFacet && !this.hasColsFacet) {
      if (rowKey !== this.TOTAL_KEY) {
        this.krameriusService.doubleAggRowFilter = {
          filterName: this.krameriusService.rowsFacetName, filterValue: this.escapeSolrQuery(rowKey)
        };
      }
    } else if (!this.hasRowsFacet && this.hasColsFacet) {
      if (colKey !== this.TOTAL_KEY) {
        this.krameriusService.doubleAggColFilter = {
          filterName: this.krameriusService.colsFacetName, filterValue: this.escapeSolrQuery(colKey)
        };
      }
    }

    this.krameriusService.page = 1;
    this.krameriusService.setVisibleView('records');
    this.krameriusService.startSearchTableRecords();
  }


  /** Záložní „celkem“, když není vybraná žádná osa (vzácné). */
  private globalTotalFallback(): number {
    let sum = 0;
    // zkusíme sečíst přes rowsFacetValues pokud existují
    if (this.krameriusService.rowsFacetName && (this.krameriusService.rowsFacetValues?.length ?? 0) > 0) {
      for (const r of this.krameriusService.rowsFacetValues) {
        sum += this.singleAggTotalForFacet(this.krameriusService.rowsFacetName, r);
      }
      return sum;
    }
    // jinak přes cols
    if (this.krameriusService.colsFacetName && (this.krameriusService.colsFacetValues?.length ?? 0) > 0) {
      for (const c of this.krameriusService.colsFacetValues) {
        sum += this.singleAggTotalForFacet(this.krameriusService.colsFacetName, c);
      }
      return sum;
    }
    return 0;
  }


  sort(col: string) {
    const effectiveCols = this.effectiveColsFacetValues();
    if (!effectiveCols.includes(col)) return;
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

    const rows = this.effectiveRowsFacetValues();
    rows.sort((a, b) => (this.getCellValue(a, colKey) - this.getCellValue(b, colKey)) * factor);

    // přepiš zobrazené pořadí do service (ať zbytek UI sedí)
    this.krameriusService.rowsFacetValues = rows.filter(k => k !== this.TOTAL_KEY);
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

    this.krameriusService.recordsLibrary = this.krameriusService.doubleAggsLibrary;

    this.krameriusService.doubleAggRowFilter = { filterName: this.krameriusService.rowsFacetName, filterValue: this.escapeSolrQuery(rowKey) };

    this.krameriusService.doubleAggColFilter = { filterName: this.krameriusService.colsFacetName, filterValue: this.escapeSolrQuery(colKey) };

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

  // sort(col: string) {
  //   if (this.sortColumn === col) {
  //     this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
  //   } else {
  //     this.sortColumn = col;
  //     this.sortDirection = 'desc';
  //   }
  //   this.sortTable();
  // }

  // private sortTable() {
  //   if (!this.sortColumn) return;

  //   const factor = this.sortDirection === 'asc' ? 1 : -1;
  //   const colKey = this.sortColumn;

  //   this.krameriusService.rowsFacetValues.sort((a, b) => {
  //     const vA = this.krameriusService.doubleAggsData[a]?.[colKey] ?? 0;
  //     const vB = this.krameriusService.doubleAggsData[b]?.[colKey] ?? 0;
  //     return (vA - vB) * factor;
  //   });
  // }

  onHScroll(el: HTMLElement): void {
    this.tableScrolled = el.scrollLeft > 0;
  }

  private csvCell(v: unknown): string {
    const s = String(v ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  }

  onDownloadTableAsCSV(): void {
    const effectiveCols = this.effectiveColsFacetValues().filter(c => !this.isColumnHidden(c));
    const effectiveRows = this.effectiveRowsFacetValues();

    const lines: string[] = [];

    // hlavička
    const headerFirst = this.krameriusService.rowsFacetName || '';
    const headerCols = effectiveCols.map(c => c === this.TOTAL_KEY ? this.TOTAL_LABEL : this.escapeSolrQuery(c));
    lines.push([headerFirst, ...headerCols].map(v => this.csvCell(v)).join(','));

    // data
    for (const r of effectiveRows) {
      const rowLabel = r === this.TOTAL_KEY ? this.TOTAL_LABEL : this.escapeSolrQuery(r);
      const vals = effectiveCols.map(c => this.getCellValue(r, c));
      lines.push([rowLabel, ...vals].map(v => this.csvCell(v)).join(','));
    }

    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const libCode =
      this.krameriusService.doubleAggsLibrary?.code ||
      this.krameriusService.query?.libraryCode || 'library';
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
