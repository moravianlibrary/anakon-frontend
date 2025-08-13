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

  openRecordsDouble(colKey: string, rowKey: string): void {

    this.krameriusService.recordsLibrary = this.krameriusService.doubleAggsLibrary;

    this.krameriusService.doubleAggRowFilter = { filterName: this.krameriusService.rowsFacetName, filterValue: rowKey };

    this.krameriusService.doubleAggColFilter = { filterName: this.krameriusService.colsFacetName, filterValue: colKey };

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

  onDownloadTableAsCSV() { }

}
