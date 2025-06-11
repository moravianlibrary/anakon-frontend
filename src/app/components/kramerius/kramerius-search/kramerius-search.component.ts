import { Component, OnInit } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusGroup, KrameriusRule } from '../../../models/kramerius-query.model';
import { DropdownService } from '../../../services/dropdown.service';
import { ApiKrameriusService } from '../../../services/api-kramerius.service';
import { forkJoin, map, tap } from 'rxjs';

@Component({
  selector: 'app-kramerius-search',
  templateUrl: './kramerius-search.component.html',
  styleUrl: './kramerius-search.component.scss'
})
export class KrameriusSearchComponent implements OnInit {

  filteredFields: string[] = [];

  rootModelFilterValues: string[] = [];
  modelFilterValues: string[] = [];
  licensesFacetFilterValues: string[] = [];
  licensesFilterValues: string[] = [];
  licensesOfAncestorsFilterValues: string[] = [];
  licensesContainsFilterValues: string[] = [];
  dsImgFullMimeFilterValues: string[] = [];
  accessibilityFilterValues: string[] = [];
  pageTypeFilterValues: string[] = [];

  dropdownFieldsNames: string[] = [
    'rootModel',
    'model',
    'licensesFacet',
    'licenses',
    'licensesOfAncestor',
    'licensesContains',
    'dsImgFullMime',
    'accessibility',
    'pageType'
  ];

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService,
    public apiKramerius: ApiKrameriusService
  ) { }

  ngOnInit(): void {
    this.filteredFields = Object.keys(this.apiKramerius.allFieldTypes);

    this.krameriusService.allLibrariesLoaded$.subscribe(() => {
      this.krameriusService.searchQuery();
    });

    this.krameriusService.librariesSelectionChanged$.subscribe(() => {
      this.loadFiltersForChosenLibraries();
    });

    this.loadFiltersForChosenLibraries();
  }


  loadFiltersForChosenLibraries(): void {
    console.log('here');

    const librariesToLoad = this.krameriusService.chosenLibrariesData.filter(
      (library) => !library.filters
    );
    console.log('librariesToLoad: ', librariesToLoad);


    const filterObservables = librariesToLoad.map((library) =>
      this.krameriusService.getFilters(library.url).pipe(
        tap((filters) => {
          library.filters = filters;
          library.loading = false;
        }),
        map((filters) => filters)
      )
    );

    if (filterObservables.length) {
      forkJoin(filterObservables).subscribe((filtersArray) => {
        filtersArray.forEach((filters) => {
          this.updateFilterItems(filters);
        });

        this.krameriusService.searchQuery(); // spustíme až po načtení filtrů
      });
    } else {
      this.krameriusService.searchQuery(); // když už všechno máme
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

  getDropdownItems(fieldName: string): string[] {
    switch (fieldName) {
      case 'rootModel':
        console.log(this.rootModelFilterValues);
        return this.rootModelFilterValues;
      case 'model':
        console.log(this.modelFilterValues);
        return this.modelFilterValues;
      case 'licensesFacet':
        console.log(this.licensesFacetFilterValues);
        return this.licensesFacetFilterValues;
      case 'licenses':
        console.log(this.licensesFilterValues);
        return this.licensesFilterValues;
      case 'licensesOfAncestor':
        console.log(this.licensesOfAncestorsFilterValues);
        return this.licensesOfAncestorsFilterValues;
      case 'licensesContains':
        return this.licensesContainsFilterValues;
      case 'dsImgFullMime':
        return this.dsImgFullMimeFilterValues;
      case 'accessibility':
        return this.accessibilityFilterValues;
      case 'pageType':
        return this.pageTypeFilterValues;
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

  onCancelQuery() {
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
    this.onAddGroup(false);
  }


  onSearch() {
    this.krameriusService.searchQuery();
  }

}
