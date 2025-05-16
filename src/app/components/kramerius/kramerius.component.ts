import { Component, ElementRef, HostListener, OnInit, Query, ViewChild } from '@angular/core';
import { KrameriusSearchService } from '../../services/kramerius-search.service';
import { LocalStorage } from '../../utils/local-storage.service';
import { KrameriusLibrary } from '../../models/kramerius-library.model';
import { KrameriusGroup, KrameriusQuery, KrameriusRule } from '../../models/kramerius-query.model';
import { DropdownService } from '../../services/dropdown.service';

@Component({
  selector: 'app-kramerius',
  templateUrl: './kramerius.component.html',
  styleUrls: ['./kramerius.component.scss']
})
export class KrameriusComponent implements OnInit {

  @ViewChild('libraryFilterInput') libraryFilterInputElement!: ElementRef<HTMLInputElement>;

  autocompleterResults: string[] = [];

  versionToFilter = '7.0.39';

  rootModelFilterValues: string[] = [];
  modelFilterValues: string[] = [];
  licensesFacetFilterValues: string[] = [];
  licensesFilterValues: string[] = [];
  licensesOfAncestorsFilterValues: string[] = [];
  licensesContainsFilterValues: string[] = [];
  dsImgFullMimeFilterValues: string[] = [];
  accessibilityFilterValues: string[] = [];
  pageTypeFilterValues: string[] = [];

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

  filteredFields: string[] = [];

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService) { }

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

      this.filteredFields = Object.keys(this.krameriusService.allFieldTypes);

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
    const pageType = filters['pageType'] || [];

    this.rootModelFilterValues = Array.from(new Set([...this.rootModelFilterValues, ...rootModels]));
    this.modelFilterValues = Array.from(new Set([...this.modelFilterValues, ...models]));
    this.licensesFacetFilterValues = Array.from(new Set([...this.licensesFacetFilterValues, ...licensesFacet]));
    this.licensesFilterValues = Array.from(new Set([...this.licensesFilterValues, ...licenses]));
    this.licensesOfAncestorsFilterValues = Array.from(new Set([...this.licensesOfAncestorsFilterValues, ...licensesOfAncestor]));
    this.licensesContainsFilterValues = Array.from(new Set([...this.licensesContainsFilterValues, ...licensesContains]));
    this.dsImgFullMimeFilterValues = Array.from(new Set([...this.dsImgFullMimeFilterValues, ...dsImgFullMime]));
    this.accessibilityFilterValues = Array.from(new Set([...this.accessibilityFilterValues, ...accessibility]));
    this.pageTypeFilterValues = Array.from(new Set([...this.pageTypeFilterValues, ...pageType]));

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

  removeColumnClicked(column: string): void {
    const index = this.krameriusService.additionalColumns.indexOf(column);

    if (index > -1) {
      this.krameriusService.additionalColumns.splice(index, 1);
    }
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

  tableNumberClicked(library: KrameriusLibrary, filterName: string, filterValue: string) {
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

  showLibrariesDialogClicked() {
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

  saveLibraryDialogSelection(): void {
    this.krameriusService.chosenLibrariesData = [...this.libraryDialogChosenLibrariesCopy];

    const chosenLibraryCodes = this.krameriusService.chosenLibrariesData.map(library => library.code).join(',');
    LocalStorage.setStringProperty('chosenLibraryCodes', chosenLibraryCodes);
    this.closeAnyDialog();

    this.krameriusService.chosenLibrariesData.forEach((library) => this.loadLibraryFilters(library));
    this.krameriusService.updateLibrariesDataSearch();
  }


  removeGroupClicked(groupId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.groups = this.krameriusService.query.groups.filter(group => group.id !== groupId);
    if (this.krameriusService.query.groups.length <= 1) {
      this.krameriusService.query.operator = undefined;
    }
  }

  onOperatorChange(groupId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const group = this.krameriusService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.operator = group.operator === 'AND' ? 'OR' : 'AND';
    }
  }

  onQueryOperatorChange() {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.operator = this.krameriusService.query.operator === 'AND' ? 'OR' : 'AND';
  }

  addGroupClicked(openDropdown = true) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const newGroup: KrameriusGroup = {
      id: this.krameriusService.generateGroupUniqueId(),
      rules: [],
      operator: undefined
    };

    this.krameriusService.query.groups.push(newGroup);

    const groupWithOperator = this.krameriusService.query.groups.find(group => group.operator !== undefined);
    if (groupWithOperator && this.krameriusService.query.operator === undefined) {
      this.krameriusService.query.operator = groupWithOperator.operator === 'AND' ? 'OR' : 'AND';
    }

    if (this.krameriusService.query.operator === undefined && this.krameriusService.query.groups.length > 1) {
      this.krameriusService.query.operator = 'OR';
    }

    this.addRuleClicked(newGroup.id, openDropdown);
  }


  addRuleClicked(groupId: string, openDropdown = true) {
    const ruleId = this.krameriusService.generateRuleUniqueId();
    this.krameriusService.query.modifiedAfterSearch = true;
    const newRule: KrameriusRule = new KrameriusRule(
      ruleId,
      '',
      '',
      [],
      '',
      false
    );
    const group = this.krameriusService.query.groups.find(group => group.id === groupId);

    if (group !== undefined) {
      group.rules.push(newRule);
      if (group.rules.length > 1 && group.operator === undefined) {
        group.operator = 'AND';
      }
    }
    if (openDropdown) {
      setTimeout(() => {
        this.dropdownService.openDropdown(ruleId);
      }, 0);
    }
  }

  removeRuleClicked(groupId: string, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const group = this.krameriusService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.rules = group.rules.filter(rule => rule.id !== ruleId);
      if (group.rules.length <= 1) {
        group.operator = undefined;
      }

    }
  }

  findRuleById(ruleId: string): KrameriusRule | undefined {
    for (const group of this.krameriusService.query.groups) {
      const rule = group.rules.find(r => r.id === ruleId);
      if (rule) {
        return rule;
      }
    }
    return undefined;
  }


  onRuleChange(value: any, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.userSelected = true;
      rule.key = value;
    }

  }

  onAutocompleterTermEntered(inputTerm: string, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = inputTerm;
    }
  }

  getAutocompleteResults(searchTerm: string, fullCode: string, ruleInput: string): void {
    this.autocompleterResults = ['a', 'b', 'c'];
    // this.krameriusService.getAutocompleteResults(searchTerm, this.krameriusService.query.library, this.marcSearchService.query.base, fullCode).subscribe((results) => {
    //   if (searchTerm === ruleInput) {
    //     this.autocompleterResults = results;
    //   }
    // });
  }


  onDeleteSearchClicked() {
    this.krameriusService.query = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      libraries: [],
      tableFields: [],
      modifiedAfterSearch: false
    };
    this.krameriusService.searchedQuery = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      libraries: [],
      tableFields: [],
      modifiedAfterSearch: false
    };
    this.addGroupClicked(false);
  }


  onSearchClick() {
    this.krameriusService.searchQuery();
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }
  }
}
