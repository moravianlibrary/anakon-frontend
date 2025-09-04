import { AfterViewInit, Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { DropdownService } from '../../../services/dropdown.service';
import { LocalStorage } from '../../../utils/local-storage.service';

@Component({
  selector: 'app-kramerius-aggregations',
  templateUrl: './kramerius-aggregations.component.html',
  styleUrl: './kramerius-aggregations.component.scss'
})
export class KrameriusAggregationsComponent implements OnInit, AfterViewInit {

  tableScrolled = false;
  @ViewChild('sc', { static: true })
  private sc!: ElementRef<HTMLDivElement>;

  sortColumn: string = 'pageCount';
  sortDirection: 'asc' | 'desc' = 'desc';
  sortColumnKey: string = '';

  hiddenColumns: string[] = [];
  hideZeroColumns: boolean = false;

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService) { }

  ngOnInit(): void {
    this.krameriusService.allLibrariesDataLoaded$.subscribe(() => {
      this.sortTableData();
      this.hiddenColumns = [];
    });
  }

  ngAfterViewInit(): void {
    this.sc.nativeElement.addEventListener('scroll', () => {
      this.tableScrolled = this.sc.nativeElement.scrollLeft > 0;
    });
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

    if (!this.krameriusService.libsInColumns) {
      // ▼ KNIHOVNY v řádcích (aktuální šablona #1)
      const colsFacetName = this.krameriusService.colsFacetName;
      const visibleCols = (this.krameriusService.colsFacetValues || [])
        .filter(c => !this.isColumnHidden(c));

      // hlavička
      lines.push(
        ['Knihovna', 'Celkem', ...visibleCols]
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
      // ▼ KNIHOVNY ve sloupcích (aktuální šablona #2)
      const libs = this.krameriusService.selectedLibrariesData || [];
      const rowsFacetName = this.krameriusService.rowsFacetName;
      const rowsVals = this.krameriusService.rowsFacetValues || [];

      // hlavička
      lines.push(
        ['Hodnota', ...libs.map(l => l.code)]
          .map(v => this.csvCell(v))
          .join(',')
      );

      // řádek "Celkem"
      lines.push(
        ['Celkem', ...libs.map(l => Number(l.pageCount ?? 0))]
          .map(v => this.csvCell(v))
          .join(',')
      );

      // ostatní řádky (facet hodnoty)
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


  escapeSolrQuery(value: unknown): string {
    const v = (value ?? '').toString();
    if (v === '') return '""'; // prázdný řetězec
    const escaped = v.replace(/([+\-!(){}\[\]^"~*?:\\/]|&&|\|\|)/g, '\\$1');
    return /\s/.test(v) ? `"${escaped}"` : escaped;
  }


  openRecords(library: KrameriusLibrary,
    facetFld: string,
    facetVal: string): void {

    this.krameriusService.recordsLibrary = library;

    if (this.krameriusService.libsInColumns) {
      if (facetFld || facetVal) {
        this.krameriusService.doubleAggRowFilter = { filterName: facetFld, filterValue: this.escapeSolrQuery(facetVal) };
      } else {
        this.krameriusService.doubleAggRowFilter = null;
      }
    } else {
      if (facetFld || facetVal) {
        this.krameriusService.doubleAggColFilter = { filterName: facetFld, filterValue: this.escapeSolrQuery(facetVal) };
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

    if (!this.krameriusService.libsInColumns) {
      // ▼ KNIHOVNY v řádcích
      const key = this.sortColumnKey; // např. "model" / "rights" apod.

      this.krameriusService.selectedLibrariesData.sort((a, b) => {
        if (this.sortColumn === 'libraryName') {
          const av = a.name || '';
          const bv = b.name || '';
          return factor * av.localeCompare(bv, 'cs');
        }

        if (this.sortColumn === 'pageCount') {
          const av = Number(a.pageCount ?? 0);
          const bv = Number(b.pageCount ?? 0);
          return factor * (av - bv);
        }

        const av = Number(a.aggregations?.[key]?.[this.sortColumn] ?? 0);
        const bv = Number(b.aggregations?.[key]?.[this.sortColumn] ?? 0);
        return factor * (av - bv);
      });

      return;
    }

    // ▼ KNIHOVNY ve sloupcích → řadíme FACET řádky
    const libByCode = new Map(
      this.krameriusService.selectedLibrariesData.map(l => [l.code, l] as const)
    );
    const rowsField = this.krameriusService.rowsFacetName;

    this.krameriusService.rowsFacetValues.sort((ra, rb) => {
      // vytažení hodnoty pro danou facet-hodnotu a vybranou knihovnu
      const val = (row: string): number => {
        const lib = libByCode.get(this.sortColumn);
        if (lib) {
          return Number(lib.aggregations?.[rowsField]?.[row] ?? 0);
        }
        // fallback: seřadit podle součtu přes knihovny (když by sortColumn nebyl kód knihovny)
        return this.krameriusService.selectedLibrariesData.reduce((sum, l) =>
          sum + Number(l.aggregations?.[rowsField]?.[row] ?? 0), 0);
      };

      const a = val(ra);
      const b = val(rb);
      return (a - b) * factor;
    });
  }


  onHScroll(el: HTMLElement): void {
    this.tableScrolled = el.scrollLeft > 0;
  }

}
