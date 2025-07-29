import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusGroup, KrameriusRule } from '../../../models/kramerius-query.model';
import { DropdownService } from '../../../services/dropdown.service';
import { ApiKrameriusService } from '../../../services/api-kramerius.service';
import { catchError, forkJoin, map, of, tap } from 'rxjs';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { StructuredDropdownGroup } from '../../../models/structured-dropdown-group.model';

@Component({
  selector: 'app-kramerius-search',
  templateUrl: './kramerius-search.component.html',
  styleUrl: './kramerius-search.component.scss'
})
export class KrameriusSearchComponent implements OnInit {

  @ViewChild('libraryFilterInput') libraryFilterInputElement!: ElementRef<HTMLInputElement>;

  showLibrariesDialog: boolean = false;
  libraryDialogSelectedLibrariesCopy: any[] = [];

  get allLibrariesSelected(): boolean {
    const selectedCodes = this.libraryDialogSelectedLibrariesCopy.map(lib => lib.code);
    return this.filteredLibraries.every(lib => selectedCodes.includes(lib.code));
  }



  librariesDialogFilterInput: string = '';
  filteredLibraries: KrameriusLibrary[] = [];


  filteredFields: string[] = [];

  rootModelValues: string[] = [];
  modelValues: string[] = [];
  licensesFacetValues: string[] = [];
  licensesValues: string[] = [];
  licensesOfAncestorsValues: string[] = [];
  licensesContainsValues: string[] = [];
  dsImgFullMimeValues: string[] = [];
  accessibilityValues: string[] = [];
  pageTypeValues: string[] = [];

  dropdownFieldsNames: string[] = [
    'root.model',
    'model',
    'licenses.facet',
    'licenses',
    'licenses_of_ancestors',
    'contains_licenses',
    'ds.img_full.mime',
    'accessibility',
    'page.type'
  ];


  displayLibraryIndex = (library: KrameriusLibrary | undefined): string => {
    return library?.name || '';
  };

  displayRows = (row: string) => {
    return row;
  };

  structuredLibraries: StructuredDropdownGroup[] = [];

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService,
    public apiKramerius: ApiKrameriusService
  ) { }

  ngOnInit(): void {
    this.filteredFields = Object.keys(this.apiKramerius.allFieldTypes);

    this.krameriusService.librariesSelectionChanged$.subscribe(() => {
      this.structuredLibraries = this.convertLibrariesToDropdownGroups(this.krameriusService.allLoadedLibraries);
      this.loadFiltersForSelectedLibraries();
    });

    this.structuredLibraries = this.convertLibrariesToDropdownGroups(this.krameriusService.allLoadedLibraries);
    this.loadFiltersForSelectedLibraries();
  }


  convertLibrariesToDropdownGroups(libraries: KrameriusLibrary[]): StructuredDropdownGroup[] {
    return [
      {
        groupItems: libraries.map(lib => ({
          groupItemTitle: lib.name,
          groupItemCode: lib.code
        }))
      }
    ];
  }

  onChangeIndex(value: any) {
    this.krameriusService.query.modifiedAfterSearch = true;

    this.krameriusService.query.libraryCode = value.itemCode;
  }

  loadFiltersForSelectedLibraries(): void {
    const librariesToLoad = this.krameriusService.selectedLibrariesData.filter(
      (library) => !library.filtersLoaded
    );

    if (!librariesToLoad.length) return;

    const filterObservables = librariesToLoad.map((library) =>
      this.krameriusService.getFilters(library.url).pipe(
        tap((filters) => {
          library.filtersLoaded = true;
          this.updateFilterItems(filters);
        }),
        catchError((err) => {
          console.error(`Chyba při načítání filtrů z ${library.url}`, err);
          return of(null);
        })
      )
    );

    forkJoin(filterObservables).subscribe((filtersArray) => {
      const successfulFilters = filtersArray.filter((filters) => filters !== null);
      if (!successfulFilters.length) {
        console.warn('Žádné filtry nebyly úspěšně načteny.');
      }
    });
  }


  loadLibraryFilters(library: any): void {
    this.krameriusService.getFilters(library.url).subscribe((filters) => {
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

    this.rootModelValues = Array.from(new Set([...this.rootModelValues, ...rootModels]));
    this.modelValues = Array.from(new Set([...this.modelValues, ...models]));
    this.licensesFacetValues = Array.from(new Set([...this.licensesFacetValues, ...licensesFacet]));
    this.licensesValues = Array.from(new Set([...this.licensesValues, ...licenses]));
    this.licensesOfAncestorsValues = Array.from(new Set([...this.licensesOfAncestorsValues, ...licensesOfAncestor]));
    this.licensesContainsValues = Array.from(new Set([...this.licensesContainsValues, ...licensesContains]));
    this.dsImgFullMimeValues = Array.from(new Set([...this.dsImgFullMimeValues, ...dsImgFullMime]));
    this.accessibilityValues = Array.from(new Set([...this.accessibilityValues, ...accessibility]));
    this.pageTypeValues = Array.from(new Set([...this.pageTypeValues, ...pageType]));

  }

  onDateRangeChanged(event: { from: number | null; to: number | null; }) {
    this.krameriusService.dateRangeChanged(event, 'year');
  }

  getDropdownItems(fieldName: string): string[] {
    switch (fieldName) {
      case 'root.model':
        console.log(this.rootModelValues);
        return this.rootModelValues;
      case 'model':
        console.log(this.modelValues);
        return this.modelValues;
      case 'licenses.facet':
        console.log(this.licensesFacetValues);
        return this.licensesFacetValues;
      case 'licenses':
        console.log(this.licensesValues);
        return this.licensesValues;
      case 'licenses_of_ancestors':
        console.log(this.licensesOfAncestorsValues);
        return this.licensesOfAncestorsValues;
      case 'contains_licenses':
        return this.licensesContainsValues;
      case 'ds.img_full.mime':
        return this.dsImgFullMimeValues;
      case 'accessibility':
        return this.accessibilityValues;
      case 'page.type':
        return this.pageTypeValues;
      default:
        return [];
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

  onAddGroup(openDropdown = true) {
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

    this.onAddRule(newGroup.id, openDropdown);
  }

  onRemoveGroup(groupId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.groups = this.krameriusService.query.groups.filter(group => group.id !== groupId);
    if (this.krameriusService.query.groups.length <= 1) {
      this.krameriusService.query.operator = undefined;
    }
  }


  onAddRule(groupId: string, openDropdown = true) {
    const ruleId = this.krameriusService.generateRuleUniqueId();
    this.krameriusService.query.modifiedAfterSearch = true;

    const newRule: KrameriusRule = new KrameriusRule(
      ruleId,
      '',
      'string',
      '',
      'text',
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


  onChangeRule(value: any, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.userSelected = true;
      rule.key = value;
    }
  }

  onRemoveRule(groupId: string, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const group = this.krameriusService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.rules = group.rules.filter(rule => rule.id !== ruleId);
      if (group.rules.length <= 1) {
        group.operator = undefined;
      }
    }
  }

  onChangeOperator(groupId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const group = this.krameriusService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.operator = group.operator === 'AND' ? 'OR' : 'AND';
    }
  }

  onChangeQueryOperator() {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.operator = this.krameriusService.query.operator === 'AND' ? 'OR' : 'AND';
  }

  onEnterAutocompleterTerm(inputTerm: string, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = inputTerm;
    }
  }

  onEnterDropdownTerm(inputTerm: string, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = inputTerm;
    }
  }

  onChangeRows(rows: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.rows = rows;
  }

  onChangeCols(cols: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.columns = cols;
  }

  onCancelQuery() {
    this.krameriusService.query = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      libraryCode: '',
      rows: '',
      librariesCodes: [],
      columns: '',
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
      libraryCode: '',
      rows: '',
      librariesCodes: [],
      columns: '',
      tableFields: [],
      modifiedAfterSearch: false
    };

    this.onAddGroup(false);
  }



  onSearch() {
    this.krameriusService.searchQuery();
  }

  isSelectedLibrary(library: any) {
    return this.libraryDialogSelectedLibrariesCopy.some((l) => library.code === l.code);
  }

  toggleDialogLibrary(library: any) {
    const index = this.libraryDialogSelectedLibrariesCopy.findIndex((l: any) => l.code === library.code);

    if (index === -1) {
      this.libraryDialogSelectedLibrariesCopy.push(library);
    }
    else {
      this.libraryDialogSelectedLibrariesCopy.splice(index, 1);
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
    const selectedCodes = this.libraryDialogSelectedLibrariesCopy.map(lib => lib.code);
    const filtered = this.filteredLibraries;

    const allFilteredSelected = filtered.every(lib => selectedCodes.includes(lib.code));

    if (allFilteredSelected) {
      this.libraryDialogSelectedLibrariesCopy = this.libraryDialogSelectedLibrariesCopy
        .filter(lib => !filtered.some(f => f.code === lib.code));
    } else {
      const additions = filtered.filter(lib => !selectedCodes.includes(lib.code));
      this.libraryDialogSelectedLibrariesCopy = [...this.libraryDialogSelectedLibrariesCopy, ...additions];
    }
  }



  onShowLibrariesDialog() {
    this.libraryDialogSelectedLibrariesCopy = [...this.krameriusService.selectedLibrariesData];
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
    this.krameriusService.saveLibraryDialogSelection(this.libraryDialogSelectedLibrariesCopy);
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
