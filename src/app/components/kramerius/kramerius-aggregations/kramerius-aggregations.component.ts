import { AfterViewInit, Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { DropdownService } from '../../../services/dropdown.service';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-kramerius-aggregations',
  templateUrl: './kramerius-aggregations.component.html',
  styleUrl: './kramerius-aggregations.component.scss'
})
export class KrameriusAggregationsComponent implements OnInit, AfterViewInit {

  tableScrolled = false;
  pastFirstCol = false;

  @ViewChild('sc', { static: true })
  private sc!: ElementRef<HTMLDivElement>;

  private firstColWidth = 240;

  sortColumn: string = 'pageCount';
  sortDirection: 'asc' | 'desc' = 'desc';
  sortColumnKey: string = '';

  hiddenColumns: string[] = [];
  hideZeroColumns: boolean = false;

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService,
    public translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.krameriusService.aggLibraryLoaded$.subscribe(() => {
      this.sortTableData();
    });

    this.krameriusService.allLibrariesDataLoaded$.subscribe(() => {
      this.sortTableData();
      this.hiddenColumns = [];
      setTimeout(() => this.recalcFirstColWidth(), 0);
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.recalcFirstColWidth(), 0);
  }

  private getStickyWidth(root: HTMLElement): number {
    const head = root.querySelector('.results-table thead .sticky-col') as HTMLElement | null;
    const body = root.querySelector('.results-table tbody .sticky-col') as HTMLElement | null;
    const wHead = head?.offsetWidth ?? 0;
    const wBody = body?.offsetWidth ?? 0;
    return Math.max(wHead, wBody);
  }

  recalcFirstColWidth(): void {
    const el = this.sc?.nativeElement;
    if (!el) return;
    const w = this.getStickyWidth(el);
    this.firstColWidth = Math.max(w || 0, 240);
    const sl = el.scrollLeft;
    this.pastFirstCol = sl >= (this.firstColWidth - 2);
  }


  onBackToSearch() {
    this.krameriusService.setVisibleView('search');
    this.krameriusService.query = this.krameriusService.searchedQuery;
    this.krameriusService.resetResults();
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

  onChangeRows(filterName: string): void {
    if (filterName === this.krameriusService.rowsFacetName) {
      filterName = '';
    }
    this.krameriusService.changeRows(filterName);
  }

  onSortByColumn(column: string, columnKey: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'desc';
    }

    this.sortColumnKey = columnKey;

    this.sortTableData();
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

  private csvCell(v: unknown): string {
    const s = String(v ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  }

  onDownloadTableAsCSV(): void {
    const lines: string[] = [];
    const ts = new Date().toISOString().replace(/[:.]/g, '-');

    const csvLibrary = this.translate.instant('krameriusAggs.csv_header_library');
    const csvTotal = this.translate.instant('krameriusAggs.csv_header_total');
    const csvValue = this.translate.instant('krameriusAggs.csv_header_value');

    if (!this.krameriusService.libsInColumns) {
      // KNIHOVNY v řádcích
      const colsFacetName = this.krameriusService.colsFacetName;
      const visibleCols = (this.krameriusService.colsFacetValues || [])
        .filter(c => !this.isColumnHidden(c));

      // hlavička
      lines.push(
        [csvLibrary, csvTotal, ...visibleCols]
          .map(v => this.csvCell(v))
          .join(',')
      );

      // data
      for (const lib of this.krameriusService.selectedLibrariesData) {
        const row = [
          lib.name ?? '',
          Number(lib.pageCount ?? 0),
          ...visibleCols.map(col => Number(lib.aggregations?.[colsFacetName]?.[col] ?? 0)),
        ];
        lines.push(row.map(v => this.csvCell(v)).join(','));
      }

    } else {
      // KNIHOVNY ve sloupcích
      const libs = this.krameriusService.selectedLibrariesData || [];
      const rowsFacetName = this.krameriusService.rowsFacetName;
      const rowsVals = this.krameriusService.rowsFacetValues || [];

      // hlavička
      lines.push(
        [csvValue, ...libs.map(l => l.code)]
          .map(v => this.csvCell(v))
          .join(',')
      );

      // řádek "Celkem"
      lines.push(
        [csvTotal, ...libs.map(l => Number(l.pageCount ?? 0))]
          .map(v => this.csvCell(v))
          .join(',')
      );

      // ostatní řádky
      for (const rv of rowsVals) {
        const vals = libs.map(lib =>
          lib.code === rv
            ? Number(lib.pageCount ?? 0)
            : Number(lib.aggregations?.[rowsFacetName]?.[rv] ?? 0)
        );
        lines.push([rv, ...vals].map(v => this.csvCell(v)).join(','));
      }
    }

    const csv = lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const filename = this.krameriusService.libsInColumns
      ? `kramerius_table_libs-in-columns_${ts}.csv`
      : `kramerius_table_libs-in-rows_${ts}.csv`;

    a.href = url;
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }


  openRecords(library: KrameriusLibrary,
    facetFld: string,
    facetVal: string): void {

    this.krameriusService.recordsLibrary = library;

    if (this.krameriusService.libsInColumns) {
      if (facetFld || facetVal) {
        this.krameriusService.doubleAggRowFilter = { filterName: facetFld, filterValue: facetVal };
      } else {
        this.krameriusService.doubleAggRowFilter = null;
      }
    } else {
      if (facetFld || facetVal) {
        this.krameriusService.doubleAggColFilter = { filterName: facetFld, filterValue: facetVal };
      } else {
        this.krameriusService.doubleAggColFilter = null;
      }
    }

    this.krameriusService.page = 1;
    this.krameriusService.setVisibleView('records');
    this.krameriusService.startSearchTableRecords();
  }

  sortTableData(): void {
    if (!this.sortColumn) return;

    const factor = this.sortDirection === 'asc' ? 1 : -1;

    const rowType = (lib: KrameriusLibrary): number => {
      if (lib.loadingAggs) return 0;
      if (lib.aggError) return 2;
      return 1;
    };

    const toNum = (v: unknown): number => {
      const n = Number(v);
      return Number.isFinite(n) ? n : 0;
    };

    // ================== 1) KNIHOVNY V ŘÁDCÍCH  ==================
    if (!this.krameriusService.libsInColumns) {
      const key = this.sortColumnKey;

      this.krameriusService.selectedLibrariesData.sort((a, b) => {
        const ta = rowType(a);
        const tb = rowType(b);

        if (ta !== tb) return ta - tb;

        if (this.sortColumn === 'libraryName') {
          const av = a.name || '';
          const bv = b.name || '';
          return factor * av.localeCompare(bv, 'cs');
        }

        if (this.sortColumn === 'pageCount') {
          const av = toNum(a.pageCount);
          const bv = toNum(b.pageCount);
          return factor * (av - bv);
        }

        const av = toNum(a.aggregations?.[key]?.[this.sortColumn] ?? 0);
        const bv = toNum(b.aggregations?.[key]?.[this.sortColumn] ?? 0);
        return factor * (av - bv);
      });

      return;
    }

    // ================== 2) KNIHOVNY VE SLOUPCÍCH ==================
    if (this.sortColumn === 'pageCount') {
      this.krameriusService.selectedLibrariesData.sort((a, b) => {
        const ta = rowType(a);
        const tb = rowType(b);

        if (ta !== tb) return ta - tb;

        const av = toNum(a.pageCount);
        const bv = toNum(b.pageCount);
        return factor * (av - bv);
      });

      return;
    }

    const libByCode = new Map(
      this.krameriusService.selectedLibrariesData.map(l => [l.code, l] as const)
    );
    const rowsField = this.krameriusService.rowsFacetName;

    this.krameriusService.rowsFacetValues.sort((ra, rb) => {
      const val = (row: string): number => {
        const lib = libByCode.get(this.sortColumn);

        if (lib) {

          if (rowType(lib) !== 1) {
            return 0;
          }
          return toNum(lib.aggregations?.[rowsField]?.[row] ?? 0);
        }

        return this.krameriusService.selectedLibrariesData.reduce((sum, l) =>
          sum + toNum(l.aggregations?.[rowsField]?.[row] ?? 0), 0);
      };

      const a = val(ra);
      const b = val(rb);
      return (a - b) * factor;
    });
  }




  @HostListener('window:resize')
  onResize(): void {
    this.recalcFirstColWidth();
  }

  onHScroll(el: HTMLElement): void {
    const sl = el.scrollLeft;
    this.tableScrolled = sl > 0;

    if (this.krameriusService.libsInColumns) return;

    const enterThreshold = Math.max(this.firstColWidth - 2, 0);                // přepnout NA ikony až po plném “podjetí”
    const exitThreshold = Math.max(this.firstColWidth - 240, 0);        // přepnout ZPĚT až víc vlevo

    let wantPast = this.pastFirstCol;
    if (!this.pastFirstCol && sl >= enterThreshold) wantPast = true;
    if (this.pastFirstCol && sl <= exitThreshold) wantPast = false;

    if (wantPast !== this.pastFirstCol) {
      const prevWidth = this.getStickyWidth(el);
      this.pastFirstCol = wantPast;

      requestAnimationFrame(() => {
        const newWidth = this.getStickyWidth(el) || prevWidth;
        const delta = prevWidth - newWidth;
        if (delta > 0) {
          el.scrollLeft = sl + delta;
        }
        this.firstColWidth = Math.max(newWidth, 56);

      });
    }
  }


}
