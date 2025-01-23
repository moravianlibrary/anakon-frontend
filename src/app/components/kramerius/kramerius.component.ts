import { Component, HostListener, OnInit } from '@angular/core';
import { KrameriusSearchService } from '../../services/kramerius-search.service';
import { LocalStorage } from '../../utils/local-storage.service';
import { KrameriusLibrary } from '../../models/kramerius-library.model';

@Component({
  selector: 'app-kramerius',
  templateUrl: './kramerius.component.html',
  styleUrls: ['./kramerius.component.scss']
})
export class KrameriusComponent implements OnInit {

  versionToFilter = '7.0.39';

  rootModelFilterValues: string[] = [];
  modelFilterValues: string[] = [];
  licensesFacetFilterValues: string[] = [];
  licensesFilterValues: string[] = [];
  licensesOfAncestorsFilterValues: string[] = [];
  licensesContainsFilterValues: string[] = [];
  dsImgFullMimeFilterValues: string[] = [];
  accessibilityFilterValues: string[] = [];

  customFilterInput: string = '';

  sortColumn: string = 'pageCount';
  sortDirection: 'asc' | 'desc' = 'desc';
  sortColumnKey: string = '';

  showLibrariesDialog: boolean = false;
  libraryDialogChosenLibrariesCopy: any[] = [];

  hiddenColumns: string[] = [];
  hideZeroColumns: boolean = false;


  constructor(public krameriusService: KrameriusSearchService) { }

  ngOnInit(): void {
    this.krameriusService.allLibrariesDataLoaded$.subscribe(() => {
      this.sortTableData();
      this.toggleHideZeroColumns(this.hideZeroColumns);
    });
    this.krameriusService.getLibraries().subscribe((libraries) => {
      this.krameriusService.allLoadedLibraries = libraries.map((library) => ({
        ...library,
        pageCount: null,
        aggregations: {},
        loading: true,
      }));

      this.loadLibrariesFromLocalStorage();

      this.krameriusService.chosenLibrariesData.forEach((library) => this.loadLibraryFilters(library));
      this.krameriusService.updateLibrariesDataSearch();
    });
  }

  loadLibrariesFromLocalStorage(): void {
    const chosenLibraryCodes = LocalStorage.getStringProperty('chosenLibraryCodes');
    if (chosenLibraryCodes) {
      const libraryCodes = chosenLibraryCodes.split(',');
      this.krameriusService.chosenLibrariesData = this.krameriusService.allLoadedLibraries.filter(library =>
        libraryCodes.includes(library.code)
      );
    } else {
      this.krameriusService.chosenLibrariesData = [...this.krameriusService.allLoadedLibraries];
    }
  }

  loadLibraryFilters(library: any): void {
    this.krameriusService.getFilters(library.url).subscribe((filters) => {
      library.filters = filters;
      library.loadingFilters = false;

      this.updateFilterItems(filters);
    });
  }

  updateFilterItems(filters: any): void {
    const rootModels = filters['rootModel'] || [];
    const models = filters['model'] || [];
    const licensesFacet = filters['licensesFacet'] || [];
    const licenses = filters['licenses'] || [];
    const licensesOfAncestor = filters['licensesOfAncestor'] || [];
    const licensesContains = filters['licensesContains'] || [];
    const dsImgFullMime = filters['dsImgFullMime'] || [];
    const accessibility = filters['accessibility'] || [];

    this.rootModelFilterValues = Array.from(new Set([...this.rootModelFilterValues, ...rootModels]));
    this.modelFilterValues = Array.from(new Set([...this.modelFilterValues, ...models]));
    this.licensesFacetFilterValues = Array.from(new Set([...this.licensesFacetFilterValues, ...licensesFacet]));
    this.licensesFilterValues = Array.from(new Set([...this.licensesFilterValues, ...licenses]));
    this.licensesOfAncestorsFilterValues = Array.from(new Set([...this.licensesOfAncestorsFilterValues, ...licensesOfAncestor]));
    this.licensesContainsFilterValues = Array.from(new Set([...this.licensesContainsFilterValues, ...licensesContains]));
    this.dsImgFullMimeFilterValues = Array.from(new Set([...this.dsImgFullMimeFilterValues, ...dsImgFullMime]));
    this.accessibilityFilterValues = Array.from(new Set([...this.accessibilityFilterValues, ...accessibility]));

  }

  rootModelMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('root.model', filter);
  }

  modelMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('model', filter);
  }

  licensesFacetMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('licenses.facet', filter);
  }

  licensesMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('licenses', filter);
  }

  licensesOfAncestorsMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('licenses_of_ancestors', filter);
  }

  licensesContainsMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('contains_licenses', filter);
  }

  dsImgFullMimeMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('ds.img_full.mime', filter);
  }

  accessibilityMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('accessibility', filter);
  }

  onDateRangeChanged(event: { from: number | null; to: number | null; }) {
    this.krameriusService.dateRangeChanged(event, 'year');
  }

  removeColumnsClicked(filterName: string): void {
    let filterValues: string[] = [];
    switch (filterName) {
      case 'root.model':
        filterValues = this.rootModelFilterValues;
        break;
      case 'model':
        filterValues = this.modelFilterValues;
        break;
      case 'licenses.facet':
        filterName = 'licenses.facet';
        filterValues = this.licensesFacetFilterValues;
        break;
      case 'licenses':
        filterName = 'licenses';
        filterValues = this.licensesFilterValues;
        break;
      case 'licenses_of_ancestors':
        filterName = 'licenses_of_ancestors';
        filterValues = this.licensesOfAncestorsFilterValues;
        break;
      case 'contains_licenses':
        filterName = 'contains_licenses';
        filterValues = this.licensesContainsFilterValues;
        break;
      case 'globální licence':
        filterName = 'licenses.facet';
        filterValues = ['dnnto', 'onsite', 'public'];
        break;
      case 'ds.img_full.mime':
        filterName = 'ds.img_full.mime';
        filterValues = this.dsImgFullMimeFilterValues;
        break;
      case 'accessibility':
        filterName = 'accessibility';
        filterValues = this.accessibilityFilterValues;
        break;
      default:
        console.error(`Unknown filter name: ${filterName}`);
        return;
    }
    this.krameriusService.removeColumns(filterName, filterValues);
  }

  addColumnsClicked(filterName: string): void {
    let filterValues: string[] = [];
    switch (filterName) {
      case 'root.model':
        filterValues = this.rootModelFilterValues;
        break;
      case 'model':
        filterValues = this.modelFilterValues;
        break;
      case 'licenses.facet':
        filterName = 'licenses.facet';
        filterValues = this.licensesFacetFilterValues;
        break;
      case 'licenses':
        filterName = 'licenses';
        filterValues = this.licensesFilterValues;
        break;
      case 'licenses_of_ancestors':
        filterName = 'licenses_of_ancestors';
        filterValues = this.licensesOfAncestorsFilterValues;
        break;
      case 'contains_licenses':
        filterName = 'contains_licenses';
        filterValues = this.licensesContainsFilterValues;
        break;
      case 'globální licence':
        filterName = 'licenses.facet';
        filterValues = ['dnnto', 'onsite', 'public'];
        break;
      case 'ds.img_full.mime':
        filterName = 'ds.img_full.mime';
        filterValues = this.dsImgFullMimeFilterValues;
        break;
      case 'accessibility':
        filterName = 'accessibility';
        filterValues = this.accessibilityFilterValues;
        break;
      default:
        console.error(`Unknown filter name: ${filterName}`);
        return;
    }
    this.krameriusService.addColumns(filterName, filterValues);
  }

  addCustomFilter(): void {
    if (this.customFilterInput.trim()) {

      this.krameriusService.toggleCustomFilter(this.customFilterInput);

      this.customFilterInput = '';
    }
  }

  removeFilter(filterName: string, filterValue: string): void {
    this.krameriusService.toggleFilter(filterName, filterValue);
  }

  removeCustomFilter(filter: string): void {
    this.krameriusService.toggleCustomFilter(filter);

  }

  removeAllFilters() {
    this.krameriusService.removeAllFilters();
  }

  removeColumnClicked(column: string): void {
    Object.keys(this.krameriusService.additionalColumns).forEach((key) => {
      const index = this.krameriusService.additionalColumns[key].indexOf(column);

      if (index > -1) {
        this.krameriusService.additionalColumns[key].splice(index, 1);
      }
    });
  }

  sortByColumn(column: string, columnKey: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'desc';
    }

    this.sortColumnKey = columnKey;

    this.sortTableData();
  }

  toggleHideZeroColumns(hide: boolean): void {
    this.hideZeroColumns = hide;
    if (!this.hideZeroColumns) {
      this.hiddenColumns = [];
    }

    else {
      const columnsToHide: string[] = [];
      const additionalColumnsKeys = Object.keys(this.krameriusService.additionalColumns);

      additionalColumnsKeys.forEach((key) => {
        this.krameriusService.additionalColumns[key].forEach((column) => {
          const isAllZero = this.krameriusService.chosenLibrariesData.every(
            (library) => (library.aggregations?.[key]?.[column] || 0) === 0
          );
          if (isAllZero) {
            columnsToHide.push(column);
          }
        });
      });

      this.hiddenColumns = columnsToHide;
    }
  }

  isColumnHidden(column: string): boolean {
    return this.hiddenColumns.includes(column);
  }

  sortTableData(): void {
    if (!this.sortColumn || !this.sortDirection) return;

    this.krameriusService.chosenLibrariesData.sort((a, b) => {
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

  tableNumberClicked(library: KrameriusLibrary, filterName: string, filterValue: string) {
    this.krameriusService.chosenLibrary = library;
    this.krameriusService.recordsTableAdditionalFilter = { filterName: filterName, filterValue: filterValue };
    this.krameriusService.notifyRecordsTableChange();
  }

  get showLibraryResults(): boolean {
    let result = false;
    this.krameriusService.showRecordsTable$.subscribe((value) => {
      result = value;
    }).unsubscribe();
    return result;
  }

  isChosenLibrary(library: any) {
    return this.libraryDialogChosenLibrariesCopy.some((l) => library.code === l.code);
  }

  toggleDialogLibrary(library: any) {
    const index = this.libraryDialogChosenLibrariesCopy.findIndex((l: any) => l.code === library.code);

    if (index === -1) {
      this.libraryDialogChosenLibrariesCopy.push(library);
    }
    else {
      this.libraryDialogChosenLibrariesCopy.splice(index, 1);
    }
  }

  selectAllDialogLibrary() {
    this.libraryDialogChosenLibrariesCopy = [...this.krameriusService.allLoadedLibraries];
  }

  unselectAllDialogLibrary() {
    this.libraryDialogChosenLibrariesCopy = [];
  }

  showLibrariesDialogClicked() {
    this.libraryDialogChosenLibrariesCopy = [...this.krameriusService.chosenLibrariesData];
    this.showLibrariesDialog = true;
  }

  closeAnyDialog() {
    this.showLibrariesDialog = false;
  }

  saveLibraryDialogSelection(): void {
    this.krameriusService.chosenLibrariesData = [...this.libraryDialogChosenLibrariesCopy];

    const chosenLibraryCodes = this.krameriusService.chosenLibrariesData.map(library => library.code).join(',');
    LocalStorage.setStringProperty('chosenLibraryCodes', chosenLibraryCodes);
    this.closeAnyDialog();

    this.krameriusService.chosenLibrariesData.forEach((library) => this.loadLibraryFilters(library));
    this.krameriusService.updateLibrariesDataSearch();
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }
  }
}
