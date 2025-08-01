import { AfterViewInit, Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { DropdownService } from '../../../services/dropdown.service';
import { ApiKrameriusService } from '../../../services/api-kramerius.service';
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

  additionalColumnNamesList: string[] = [
    'root.model',
    'model',
    'licenses.facet',
    'licenses',
    'contains_licenses',
    'licenses_of_ancestors',
    'ds.img_full.mime',
    'accessibility',
    'page.type'
  ];
  additionalRowNamesList: string[] = [
    'root.model',
    'model',
    'licenses.facet',
    'licenses',
    'contains_licenses',
    'licenses_of_ancestors',
    'ds.img_full.mime',
    'accessibility',
    'page.type'
  ];

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService,
    public apiKramerius: ApiKrameriusService) { }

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
    this.krameriusService.visibleView = 'search';
  }

  onChangeColumns(filterName: string): void {
    if (filterName === this.krameriusService.additionalColumnsFilterName) {
      filterName = '';
    }
    this.krameriusService.addColumns(filterName);
  }

  onRemoveColumn(column: string): void {
    const index = this.krameriusService.additionalColumns.indexOf(column);

    if (index > -1) {
      this.krameriusService.additionalColumns.splice(index, 1);
    }
  }

  onChangeRows(filterName: string): void {
    if (!this.krameriusService.doubleAggsLibrary) {
      this.krameriusService.doubleAggsLibrary = this.krameriusService.selectedLibrariesData[0];
    }
    if (filterName === this.krameriusService.additionalRowsFilterName) {
      filterName = '';
    }
    this.krameriusService.addRows(filterName);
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

      this.krameriusService.additionalColumns.forEach((column) => {
        const isAllZero = this.krameriusService.selectedLibrariesData.every(
          (library) => (library.aggregations?.[this.krameriusService.additionalColumnsFilterName]?.[column] || 0) === 0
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

  sortTableData(): void {
    if (!this.sortColumn || !this.sortDirection) return;

    this.krameriusService.selectedLibrariesData.sort((a, b) => {
      if (this.sortColumn === 'libraryName') {
        const valueA = a.name;
        const valueB = b.name;
        return this.sortDirection === 'asc' ? valueA.localeCompare(valueB) : valueB.localeCompare(valueA);
      }
      else {
        if (this.sortColumn === 'pageCount') {
          const valueA = Number(a[this.sortColumn]);
          const valueB = Number(b[this.sortColumn]);

          if (valueA !== undefined && valueB !== undefined) {
            return this.sortDirection === 'asc'
              ? valueA - valueB
              : valueB - valueA;
          }
          return 0;
        }
        else {
          const valueA = Number(a.aggregations[this.sortColumnKey][this.sortColumn] || 0);
          const valueB = Number(b.aggregations[this.sortColumnKey][this.sortColumn] || 0);

          return this.sortDirection === 'asc'
            ? valueA - valueB
            : valueB - valueA;
        }
      }
    });
  }

  onClickTableNumber(library: KrameriusLibrary, filterName: string, filterValue: string) {
    this.krameriusService.selectedLibrary = library;
    this.krameriusService.recordsTableAdditionalFilter = { filterName: filterName, filterValue: filterValue };
    this.krameriusService.page = 1;
    this.krameriusService.visibleView = 'results';
    this.krameriusService.startSearchTableRecords();
  }

  onHScroll(el: HTMLElement): void {
    this.tableScrolled = el.scrollLeft > 0;
  }

}
