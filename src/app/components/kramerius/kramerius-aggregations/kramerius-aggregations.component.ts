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

  // sortTableData(): void {
  //   if (!this.sortColumn || !this.sortDirection) return;

  //   this.krameriusService.selectedLibrariesData.sort((a, b) => {
  //     if (this.sortColumn === 'libraryName') {
  //       const valueA = a.name;
  //       const valueB = b.name;
  //       return this.sortDirection === 'asc' ? valueA.localeCompare(valueB) : valueB.localeCompare(valueA);
  //     }
  //     else {
  //       if (this.sortColumn === 'pageCount') {
  //         const valueA = Number(a[this.sortColumn]);
  //         const valueB = Number(b[this.sortColumn]);

  //         if (valueA !== undefined && valueB !== undefined) {
  //           return this.sortDirection === 'asc'
  //             ? valueA - valueB
  //             : valueB - valueA;
  //         }
  //         return 0;
  //       }
  //       else {
  //         const valueA = Number(a.aggregations[this.sortColumnKey][this.sortColumn] || 0);
  //         const valueB = Number(b.aggregations[this.sortColumnKey][this.sortColumn] || 0);

  //         return this.sortDirection === 'asc'
  //           ? valueA - valueB
  //           : valueB - valueA;
  //       }
  //     }
  //   });
  // }

  /** otevře Results:
 *  • library  – vybraná knihovna
 *  • facetFld – název facet-pole  ('' ⇒ bez dodatečného filtru)
 *  • facetVal – hodnota facetu    ('' ⇒ bez dodatečného filtru)
 */
  openRecords(library: KrameriusLibrary,
    facetFld: string,
    facetVal: string): void {

    const s = this.krameriusService;
    s.recordsLibrary = library;

    if (facetFld && facetVal) {
      s.recordsTableAdditionalFilter = { filterName: facetFld, filterValue: facetVal };
    } else {
      s.recordsTableAdditionalFilter = undefined!;
    }

    s.page = 1;
    s.setVisibleView('records');      // pamatuje si previousView
    s.startSearchTableRecords();
  }


  sortTableData() {
    if (!this.sortColumn) { return; }

    const { multiAggData, rowsFacetValues, libsInColumns } = this.krameriusService;
    const factor = this.sortDirection === 'asc' ? 1 : -1;

    /* třídíme vždy seznam řádků */
    rowsFacetValues.sort((a, b) => {
      const vA = libsInColumns
        ? multiAggData[a]?.[this.sortColumn] ?? 0
        : (this.sortColumn === 'pageCount'
          ? this.krameriusService.selectedLibrariesData
            .find(l => l.code === a)?.pageCount ?? 0   // knihovna = řádek
          : multiAggData[a]?.[this.sortColumn] ?? 0);

      const vB = libsInColumns
        ? multiAggData[b]?.[this.sortColumn] ?? 0
        : (this.sortColumn === 'pageCount'
          ? this.krameriusService.selectedLibrariesData
            .find(l => l.code === b)?.pageCount ?? 0
          : multiAggData[b]?.[this.sortColumn] ?? 0);

      return (vA - vB) * factor;
    });
  }


  onClickTableNumber(library: KrameriusLibrary, filterName: string, filterValue: string) {
    this.krameriusService.recordsLibrary = library;
    this.krameriusService.recordsTableAdditionalFilter = { filterName: filterName, filterValue: filterValue };
    this.krameriusService.page = 1;
    this.krameriusService.setVisibleView('records');
    this.krameriusService.startSearchTableRecords();
  }

  onHScroll(el: HTMLElement): void {
    this.tableScrolled = el.scrollLeft > 0;
  }

}
