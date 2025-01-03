import { Component, HostListener, OnInit } from '@angular/core';
import { KrameriusSearchService } from '../../services/kramerius-search.service';
import { LocalStorage } from '../../utils/local-storage.service';

@Component({
  selector: 'app-kramerius',
  templateUrl: './kramerius.component.html',
  styleUrls: ['./kramerius.component.scss']
})
export class KrameriusComponent implements OnInit {

  versionToFilter = '7.0.39';

  rootModelFilterValues: string[] = [];
  modelFilterValues: string[] = [];
  licenceFilterValues: string[] = [];

  customFilterInput: string = '';

  sortColumn: string = 'pageCount';
  sortDirection: 'asc' | 'desc' = 'desc';
  sortColumnKey: string = '';

  showLibrariesDialog: boolean = false;
  libraryDialogLibrariesCopy: any[] = [];

  constructor(public krameriusService: KrameriusSearchService) { }

  ngOnInit(): void {
    this.krameriusService.allDataLoaded$.subscribe(() => {
      this.sortTableData();
    });
    this.krameriusService.getLibraries().subscribe((libraries) => {
      this.krameriusService.allLoadedLibraries = libraries.map((library) => ({
        ...library,
        pageCount: null,
        aggregations: {},
        loading: true,
      }));

      this.loadLibrariesFromLocalStorage();

      this.krameriusService.libraries.forEach((library) => this.loadLibraryFilters(library));
      this.krameriusService.updateLibrariesSearch();
    });
  }

  loadLibrariesFromLocalStorage(): void {
    const chosenLibraryCodes = LocalStorage.getStringProperty('chosenLibraryCodes');
    if (chosenLibraryCodes) {
      const libraryCodes = chosenLibraryCodes.split(',');
      this.krameriusService.libraries = this.krameriusService.allLoadedLibraries.filter(library =>
        libraryCodes.includes(library.code)
      );
    } else {
      this.krameriusService.libraries = [...this.krameriusService.allLoadedLibraries];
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
    const licenses = filters['licenses'] || [];

    this.rootModelFilterValues = Array.from(new Set([...this.rootModelFilterValues, ...rootModels]));
    this.modelFilterValues = Array.from(new Set([...this.modelFilterValues, ...models]));
    this.licenceFilterValues = Array.from(new Set([...this.licenceFilterValues, ...licenses]));
  }

  rootModelMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('root.model', filter);
  }

  modelMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('model', filter);
  }

  licenseMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('licenses', filter);
  }

  onDateRangeChanged(event: { from: number | null; to: number | null; }) {
    this.krameriusService.dateRangeChanged(event, 'year');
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
        filterValues = this.licenceFilterValues;
        break;
      case 'globální licence':
        filterName = 'licenses';
        filterValues = ['dnnto', 'onsite', 'public'];
        break;
      default:
        console.error(`Unknown filter name: ${filterName}`);
        return;
    }
    console.log(filterName);

    console.log(filterValues);

    this.krameriusService.addColumns(filterName, filterValues);
  }

  addCustomFilter(): void {
    if (this.customFilterInput.trim()) {
      const [filterName, filterValue] = this.customFilterInput.split(':');
      if (filterName && filterValue) {
        this.krameriusService.toggleFilter(filterName.trim(), filterValue.trim());
      }
      this.customFilterInput = '';
    }
  }

  removeFilter(filterName: string, filterValue: string): void {
    this.krameriusService.toggleFilter(filterName, filterValue);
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

  sortTableData(): void {
    if (!this.sortColumn || !this.sortDirection) return;

    this.krameriusService.libraries.sort((a, b) => {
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

  tableNumberClicked(library: string, filterName: string, filterValue: string) {
    this.krameriusService.resultsLibrary = library;
    this.krameriusService.resultsAdditionalFilter = { filterName: filterName, filterValue: filterValue };
    this.krameriusService.notifyLibraryResultsChange();
  }

  get showLibraryResults(): boolean {
    let result = false;
    this.krameriusService.showLibraryResults$.subscribe((value) => {
      result = value;
    }).unsubscribe();
    return result;
  }

  isChosenLibrary(library: any) {
    return this.libraryDialogLibrariesCopy.some((l) => library.code === l.code);
  }

  toggleDialogLibrary(library: any) {
    const index = this.libraryDialogLibrariesCopy.findIndex((l: any) => l.code === library.code);

    if (index === -1) {
      this.libraryDialogLibrariesCopy.push(library);
    }
    else {
      this.libraryDialogLibrariesCopy.splice(index, 1);
    }
  }

  showLibrariesDialogClicked() {
    this.libraryDialogLibrariesCopy = [...this.krameriusService.libraries];
    this.showLibrariesDialog = true;
  }

  closeAnyDialog() {
    this.showLibrariesDialog = false;
  }

  saveLibraryDialogSelection(): void {
    this.krameriusService.libraries = [...this.libraryDialogLibrariesCopy];

    const chosenLibraryCodes = this.krameriusService.libraries.map(library => library.code).join(',');
    LocalStorage.setStringProperty('chosenLibraryCodes', chosenLibraryCodes);
    this.closeAnyDialog();

    this.krameriusService.libraries.forEach((library) => this.loadLibraryFilters(library));
    this.krameriusService.updateLibrariesSearch();
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }
  }
}
