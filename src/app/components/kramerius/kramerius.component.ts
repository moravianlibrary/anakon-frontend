import { Component, ElementRef, HostListener, OnInit, Query, ViewChild } from '@angular/core';
import { KrameriusSearchService } from '../../services/kramerius-search.service';
import { LocalStorage } from '../../utils/local-storage.service';
import { KrameriusLibrary } from '../../models/kramerius-library.model';
import { KrameriusGroup, KrameriusQuery, KrameriusRule } from '../../models/kramerius-query.model';
import { DropdownService } from '../../services/dropdown.service';
import { forkJoin, from, of } from 'rxjs';
import { map, catchError, concatMap, mergeMap, toArray, tap } from 'rxjs/operators';
import { ApiKrameriusService } from '../../services/api-kramerius.service';


@Component({
  selector: 'app-kramerius',
  templateUrl: './kramerius.component.html',
  styleUrls: ['./kramerius.component.scss']
})
export class KrameriusComponent implements OnInit {

  @ViewChild('libraryFilterInput') libraryFilterInputElement!: ElementRef<HTMLInputElement>;

  versionToFilter = '7.0.39';

  customFilterInput: string = '';

  sortColumn: string = 'pageCount';
  sortDirection: 'asc' | 'desc' = 'desc';
  sortColumnKey: string = '';

  showLibrariesDialog: boolean = false;
  libraryDialogChosenLibrariesCopy: any[] = [];
  allLibrariesSelected: boolean = true;
  librariesDialogFilterInput: string = '';
  filteredLibraries: KrameriusLibrary[] = [];

  hiddenColumns: string[] = [];
  hideZeroColumns: boolean = false;

  loadingAutocompleterResults: boolean = false;

  additionalColumnNamesList: string[] = [
    'root.model',
    'model',
    'licenses.facet',
    'globální licence',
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

    this.krameriusService.getLibraries().subscribe((libraries) => {
      this.krameriusService.allLoadedLibraries = libraries.map((library) => ({
        ...library,
        pageCount: null,
        aggregations: {},
        loading: true,
      }));
      this.loadLibrariesFromLocalStorage();
      this.krameriusService.allLibrariesLoadedSubject.next();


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

  pageTypeMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter('page.type', filter);
  }

  onDateRangeChanged(event: { from: number | null; to: number | null; }) {
    this.krameriusService.dateRangeChanged(event, 'year');
  }

  changeColumnsClicked(filterName: string): void {
    if (filterName === this.krameriusService.additionalColumnsFilterName) {
      filterName = '';
    }
    this.krameriusService.addColumns(filterName);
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

  onRemoveColumn(column: string): void {
    const index = this.krameriusService.additionalColumns.indexOf(column);

    if (index > -1) {
      this.krameriusService.additionalColumns.splice(index, 1);
    }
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
        const isAllZero = this.krameriusService.chosenLibrariesData.every(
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

  onClickTableNumber(library: KrameriusLibrary, filterName: string, filterValue: string) {
    this.krameriusService.chosenLibrary = library;
    this.krameriusService.recordsTableAdditionalFilter = { filterName: filterName, filterValue: filterValue };
    this.krameriusService.page = 1;
    this.krameriusService.startSearchTableRecords();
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

  onLibraryDialogInputChange(event: any) {
    let input = event.target.value;
    this.filterLibrariesInLibraryDialog(input);
  }

  filterLibrariesInLibraryDialog(input: string) {
    const lowerInput = input.toLowerCase().trim();

    this.filteredLibraries = this.krameriusService.allLoadedLibraries
      .filter((library) => {
        return (
          library.name?.toLowerCase().includes(lowerInput) ||
          library.sigla?.toLowerCase().includes(lowerInput) ||
          library.code?.toLowerCase().includes(lowerInput)
        );
      })
      .sort((a, b) => {
        const nameA = a.name?.toLowerCase() || '';
        const nameB = b.name?.toLowerCase() || '';
        return nameA.localeCompare(nameB);
      });
  }



  allDialogLibraryClicked() {
    if (this.allLibrariesSelected) {
      this.libraryDialogChosenLibrariesCopy = [];
      this.allLibrariesSelected = false;
    } else {
      this.libraryDialogChosenLibrariesCopy = [...this.krameriusService.allLoadedLibraries];
      this.allLibrariesSelected = true;
    }
  }

  onShowLibrariesDialog() {
    this.libraryDialogChosenLibrariesCopy = [...this.krameriusService.chosenLibrariesData];
    this.filteredLibraries = ([...this.krameriusService.allLoadedLibraries]).sort((a, b) => {
      const nameA = a.name?.toLowerCase() || '';
      const nameB = b.name?.toLowerCase() || '';
      return nameA.localeCompare(nameB);
    });
    this.librariesDialogFilterInput = '';
    this.showLibrariesDialog = true;

    setTimeout(() => {
      this.libraryFilterInputElement?.nativeElement.focus();
    }, 0);
  }

  closeAnyDialog() {
    this.showLibrariesDialog = false;
  }

  onSaveLibraryDialogSelection(): void {
    this.krameriusService.saveLibraryDialogSelection(this.libraryDialogChosenLibrariesCopy);
    this.closeAnyDialog();
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }
  }
}
