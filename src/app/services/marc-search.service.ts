import { EventEmitter, Injectable } from '@angular/core';
import { MARCSearchField, MARCSearchSubfield, FilteredResult } from '../models/marc-search.model';
import { MarcRule, MARCQuery, MARCField, MARCGroup, MarcAggregation } from '../models/marc-query.model';
import { ApiService } from './api.service';
import { BehaviorSubject, Observable, catchError, map, of, tap, throwError } from 'rxjs';
import { MARCTranslateService } from './marc-translate.service';
import { AggregationTableData } from '../models/marc-aggregation-result.model';
import { LocalStorage } from '../utils/local-storage.service';
import { determineFieldType, extractFieldCode } from '../utils/marc-utils';
import { StructuredDropdownGroup, StructuredDropdownItem } from '../models/structured-dropdown-group.model';

@Injectable({
  providedIn: 'root'
})
export class MarcSearchService {

  private showResultsSubject = new BehaviorSubject<boolean>(false);
  showResults$ = this.showResultsSubject.asObservable();
  visibleView: MarcVisibleView = 'search';
  previousView: MarcVisibleView = 'search';

  showCodes: boolean = false;

  results: any[] = [];
  resultsCount: number = 0;
  aggResultsCount: number = 0;
  isLoading = false;
  filteredResults: FilteredResult[] = [];

  controlFields: string[] = [];

  aggResults: AggregationTableData[] = [];
  sortAggField: string = 'count';
  sortAggOrder: 'asc' | 'desc' | undefined = 'desc';
  aggKeys: string[] = [];
  currentAggResultIndex: number = 0;
  currentAggResultRow: AggregationTableData;
  aggRowCount: number = 0;
  searchInAggValues: string[] = [];

  originAggPage = 1;
  originAggPageSize = 50;

  itemsPerPage = 50;
  page = 1;

  itemsPerPageAgg = 50;
  pageAgg = 1;

  jsonData: any;

  sortFieldFullCode: string = '';
  sortOrder: 'asc' | 'desc' | undefined;

  splitByFullCode: string = '';
  showFullUrl: boolean = false;

  private idRuleCounter = 0;
  private idGroupCounter = 0;
  private idFieldCounter = 0;

  private savedQueriesSubject = new BehaviorSubject<MARCQuery[]>([]);
  savedQueries$ = this.savedQueriesSubject.asObservable();
  savedQuerySelected = new EventEmitter<any>();

  private queriesLoadedSubject = new BehaviorSubject<boolean>(false);
  public queriesLoaded$ = this.queriesLoadedSubject.asObservable();


  query: MARCQuery = {
    id: 'new-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    base: 'Všechny báze',
    library: 'mzk',
    aggregation1: new MarcAggregation('agg-1', '', '', false),
    aggregation2: new MarcAggregation('agg-2', '', '', false),
    aggregation3: new MarcAggregation('agg-3', '', '', false),
    tableFields: [],
    modifiedAfterSearch: false
  };

  searchedQuery: MARCQuery = {
    id: 'new-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    base: 'Všechny báze',
    library: 'mzk',
    aggregation1: new MarcAggregation('agg-1', '', '', false),
    aggregation2: new MarcAggregation('agg-2', '', '', false),
    aggregation3: new MarcAggregation('agg-3', '', '', false),
    tableFields: [],
    modifiedAfterSearch: false
  };

  searchedAggKeys: string[] = [];
  searchedNewRule: MARCField;

  private currentIndex = 0;

  structuredDataFields: StructuredDropdownGroup[] = [];
  structuredAllFields: StructuredDropdownGroup[] = [];

  indicatorValues: string[] = [
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9"
  ];

  quantifierValues: string[] = [
    'Alespoň jedno',
    'Všechna',
    'Více než',
    'Méně než',
    'Právě'
  ];

  private dataCodes = [
    { field: '100', subfields: ['a', 'd', '4', '7'] },
    { field: '700', subfields: ['a', 'd', '4', '7'] },
    { field: '245', subfields: ['a', 'b', 'n', 'p'] },
    { field: '910', subfields: ['a', 'b'] },
    { field: '856', subfields: ['u', 'y', 'z'] },
    { field: '260', subfields: ['a', 'b', 'c'] }
  ];

  private controlCodes = [
    { field: '001', subfields: [] },
    { field: '008', subfields: ['0-5', '6', '7-10', '11-14', '15-17', '18-34', '35-37', '38', '39'] }
  ];

  tableFieldFullCodes: string[] = [
    'df_856.u',
    'df_245.a',
    'cf_001'
  ];

  comparisonValuesPositive: string[] = [
    'je rovno',
    // 'obsahuje',
    // 'začíná na',
    // 'končí na',
    'existuje',
    'regEx'
  ];

  comparisonValuesNegative: string[] = [
    'není rovno',
    // 'neobsahuje',
    // 'nezačíná na',
    // 'nekončí na',
    'neexistuje',
    'negRegEx'
  ];

  indicatorComparisonValuesPositive: string[] = [
    'je rovno',
    'existuje'
  ];

  indicatorComparisonValuesNegative: string[] = [
    'není rovno',
    'neexistuje'
  ];

  librariesWithBases: { [library: string]: string[] } = {};
  libraries: string[] = [];
  bases: string[] = [];

  constructor(
    private api: ApiService,
    private marcTranslateService: MARCTranslateService
  ) {
    this.generateStructuredDropdownValues();
    this.query.tableFields = this.tableFieldFullCodes;
    this.searchedQuery.tableFields = this.tableFieldFullCodes;
    this.getSavedMarcQueries();
  }

  search(searchVisibleQuery = true): Observable<any> {
    this.aggResults = [];
    this.isLoading = true;

    if (searchVisibleQuery) {
      this.query.modifiedAfterSearch = false;
    }

    let requestQuery = searchVisibleQuery
      ? this.deepCopyQuery(this.query)
      : this.deepCopyQuery(this.searchedQuery);

    // Nový způsob kontroly platných agregací
    const validAggregations = [requestQuery.aggregation1, requestQuery.aggregation2, requestQuery.aggregation3]
      .filter(agg => agg.fieldCode?.trim() && agg.subfieldCode?.trim() && agg.userSelected);

    requestQuery.groups.forEach(group => {
      group.fields.forEach(field => {
        field.rules.forEach(rule => {
          const fieldType = (determineFieldType(field.fieldCode));
          let fullCode = fieldType + '_' + field.fieldCode + (rule.subfieldCode ? ('.' + rule.subfieldCode) : '');
          if (field.fieldCode === 'LDR' || field.fieldCode === 'LEADER') {
            fullCode = field.fieldCode;
          }
          if (
            !(fieldType === 'df' && (!rule.subfieldCode)) &&
            !requestQuery.tableFields.includes(fullCode) &&
            field.fieldUserSelected
          ) {
            requestQuery.tableFields.push(fullCode);
          }
        });
      });
    });

    // this.searchedQuery.tableFields.forEach(tableField => {
    //   if (!requestQuery.tableFields.includes(tableField)) {
    //     requestQuery.tableFields.push(tableField);
    //   }
    // });

    requestQuery.tableFields = this.sortTableFields(requestQuery.tableFields);

    if (searchVisibleQuery) {
      this.searchedQuery = this.deepCopyQuery(requestQuery);
      this.searchedAggKeys = validAggregations.map(agg => 'df_' + agg.fieldCode + '.' + agg.subfieldCode);
      this.previousView = this.visibleView;

      if (validAggregations.length === 0) {
        this.visibleView = 'results';
      } else {
        this.visibleView = 'agg';
      }
    }


    // if (this.visibleView === 'agg') {
    //   const searchedAggKeys = this.searchedAggKeys;

    //   return this.api.search(requestQuery, '_count', this.sortAggOrder, true, this.itemsPerPage, this.searchFrom()).pipe(
    //     tap(response => {
    //       this.isLoading = false;

    //       if (response.aggregations) {
    //         const processedRows = this.processAggregation(response.aggregations, searchedAggKeys);
    //         this.aggResults = processedRows;
    //         this.sortAggField = 'count';
    //         this.sortAggOrder = 'desc';
    //         this.sortAggTable();
    //         this.showResultsSubject.next(true);
    //       } else {
    //         this.setResults(response.hits.hits);
    //         this.resultsCount = response.hits.total.value;
    //         this.visibleView === 'results'
    //       }
    //     }),
    //     catchError(error => this.handleError(error))
    //   );
    // } 

    // if (this.visibleView === 'agg') {
    //   const limitAgg = this.pageAgg * this.itemsPerPageAgg;

    //   return this.api.search(
    //     requestQuery,
    //     '_count',
    //     this.sortAggOrder,
    //     true,
    //     limitAgg,
    //     this.searchFrom()
    //   ).pipe(
    //     tap(response => {
    //       this.isLoading = false;

    //       if (response.aggregations) {
    //         const processedRows = this.processAggregation(response.aggregations, this.searchedAggKeys);
    //         this.aggResults = processedRows;
    //         this.sortAggField = 'count';
    //         this.sortAggOrder = 'desc';
    //         this.sortAggTable();

    //         this.aggResultsCount = this.aggResults.length;

    //         this.showResultsSubject.next(true);
    //       } else {
    //         this.setResults(response.hits.hits);
    //         this.resultsCount = response.hits.total.value;
    //         this.visibleView = 'results';
    //       }
    //     }),
    //     catchError(error => this.handleError(error))
    //   );
    // }

    if (this.visibleView === 'agg') {
      const searchedAggKeys = this.searchedAggKeys;

      const limitAgg = this.pageAgg * this.itemsPerPageAgg;

      return this.api.search(requestQuery, '_count', this.sortAggOrder, true, limitAgg, 0).pipe(
        tap(response => {
          this.isLoading = false;

          if (response.aggregations) {
            const processedRows = this.processAggregation(response.aggregations, searchedAggKeys);

            this.aggResults = processedRows;

            this.aggReachedEnd = processedRows.length < limitAgg;

            this.sortAggField = 'count';
            this.sortAggOrder = 'desc';
            this.sortAggTable();
            this.showResultsSubject.next(true);
          } else {
            this.setResults(response.hits.hits);
            this.resultsCount = response.hits.total.value;
            this.visibleView === 'results';
          }
        }),
        catchError(error => this.handleError(error))
      );
    }


    else {
      return this.api.search(requestQuery, this.sortFieldFullCode, this.sortOrder, false, this.itemsPerPage, this.searchFrom()).pipe(
        tap(response => {
          this.isLoading = false;
          this.setResults(response.hits.hits);
          this.resultsCount = response.hits.total.value;
        }),
        catchError(error => this.handleError(error))
      );
    }
  }


  setAggOrigin(page: number, size: number) {
    this.originAggPage = page;
    this.originAggPageSize = size;
  }

  aggOriginStart(): number {
    return (this.originAggPage - 1) * this.originAggPageSize;
  }

  aggOriginEnd(): number {
    return Math.min(this.aggResults.length, this.aggOriginStart() + this.originAggPageSize) - 1;
  }

  getAggOriginSlice(): AggregationTableData[] {
    const start = this.aggOriginStart();
    return this.aggResults.slice(start, start + this.originAggPageSize);
  }

  canGoPrevInAggOrigin(): boolean {
    return this.currentAggResultIndex > this.aggOriginStart();
  }

  canGoNextInAggOrigin(): boolean {
    return this.currentAggResultIndex < this.aggOriginEnd();
  }

  aggPageStart(): number {
    return (this.pageAgg - 1) * this.itemsPerPageAgg;
  }

  getAggOptionLabel = (row: AggregationTableData): string => {
    return this.searchedAggKeys.map(k => row.keyValuePairs[k] ?? 'NaN').join(' | ');
  };

  getGlobalIndexForAggRow(row: AggregationTableData): number {
    const idx = this.aggResults.indexOf(row);
    if (idx >= 0) return idx;
    const want = this.getAggOptionLabel(row);
    return this.aggResults.findIndex(r => this.getAggOptionLabel(r) === want);
  }


  aggSearchFrom(): number {
    return (this.pageAgg - 1) * this.itemsPerPageAgg;
  }
  getAggPageSlice(): AggregationTableData[] {
    const start = this.aggSearchFrom();
    const end = start + this.itemsPerPageAgg;
    return this.aggResults.slice(start, end);
  }

  private aggReachedEnd = false;
  hasMoreAgg(): boolean {
    return !this.aggReachedEnd;
  }

  aggDisplayFrom(): number {
    if (!this.aggResults.length) return 0;
    const start = (this.pageAgg - 1) * this.itemsPerPageAgg + 1;
    return Math.min(start, this.aggResults.length);
  }
  aggDisplayTo(): number {
    if (!this.aggResults.length) return 0;
    const end = this.pageAgg * this.itemsPerPageAgg;
    return Math.min(end, this.aggResults.length);
  }

  onPageAggChanged(page: number): Observable<any> {
    const loadedPages = this.loadedAggPages();
    const needsFetch = page > loadedPages && this.hasMoreAgg();

    this.pageAgg = page;

    if (!needsFetch) {
      return of(null);
    }
    return this.search(true);
  }



  searchInAgg(row: AggregationTableData, index: number): Observable<any> {
    this.searchInAggValues = [];
    this.isLoading = true;
    this.visibleView = 'results';
    this.previousView = 'agg';
    this.searchedQuery.modifiedAfterSearch = false;

    const requestQuery = this.deepCopyQuery(this.searchedQuery);

    const aggregations = [requestQuery.aggregation1, requestQuery.aggregation2, requestQuery.aggregation3];
    const validAggregations = aggregations.filter(agg =>
      agg.fieldCode?.trim() && agg.subfieldCode?.trim() && agg.userSelected
    );

    // Získání hodnoty ze záznamu tabulky pro agregaci
    const aggFields: MARCField[] = [];

    for (const agg of validAggregations) {
      const fullCode = `${agg.fieldCode}.${agg.subfieldCode}`;
      const value = row.keyValuePairs[`df_${fullCode}`];

      this.searchInAggValues.push(value);

      const comparison: 'equals' | 'not-equals' =
        value && value !== 'N/A' ? 'equals' : 'not-equals';

      const rule = new MarcRule(
        `agg-rule-${agg.id}`,
        agg.subfieldCode,
        comparison,
        value,
        false
      );

      let existingField = aggFields.find(f => f.fieldCode === agg.fieldCode);

      if (existingField) {
        existingField.rules.push(rule);
      } else {
        const type = determineFieldType(agg.fieldCode);
        const newField = new MARCField(
          `agg-field-${agg.id}`,
          agg.fieldCode,
          true,
          [rule]
        );
        aggFields.push(newField);
      }

      // přidání do tabulky zobrazených polí pokud tam není
      const tableFieldKey = `df_${fullCode}`;
      if (!requestQuery.tableFields.includes(tableFieldKey)) {
        requestQuery.tableFields.push(tableFieldKey);
      }
    }

    return this.api
      .search(
        requestQuery,
        this.sortFieldFullCode || undefined,
        this.sortOrder,
        false,
        this.itemsPerPage,
        this.searchFrom(),
        aggFields
      )
      .pipe(
        tap(response => {
          this.currentAggResultIndex = index;
          this.currentAggResultRow = row;
          this.setResults(response.hits.hits);
          this.resultsCount = response.hits.total.value;

          this.isLoading = false;
        }),
        catchError(error => this.handleError(error))
      );
  }

  onPageChanged(page: number): Observable<any> {
    this.page = page;

    if (this.visibleView === 'results' && this.previousView === 'agg') {
      return this.searchInAgg(this.currentAggResultRow, this.currentAggResultIndex).pipe(
        tap(() => {
        })
      );
    } else {
      return this.search(false).pipe(
        tap(() => {
        })
      );
    }
  }


  setVisibleView(next: 'search' | 'agg' | 'results'): void {
    if (next === 'results' && this.visibleView !== 'results') {
      this.previousView = this.visibleView;
    }
    this.visibleView = next;
  }

  resetData(): void {
    this.query = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      base: 'Všechny báze',
      library: 'MZK',
      aggregation1: new MarcAggregation('agg-1', '', '', false),
      aggregation2: new MarcAggregation('agg-2', '', '', false),
      aggregation3: new MarcAggregation('agg-3', '', '', false),
      tableFields: this.tableFieldFullCodes,
      modifiedAfterSearch: false
    };

    this.searchedQuery = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      base: 'Všechny báze',
      library: 'MZK',
      aggregation1: new MarcAggregation('agg-1', '', '', false),
      aggregation2: new MarcAggregation('agg-2', '', '', false),
      aggregation3: new MarcAggregation('agg-3', '', '', false),
      tableFields: this.tableFieldFullCodes,
      modifiedAfterSearch: false
    };
    this.itemsPerPage = 50;
    this.results = [];
    this.aggResults = [];
    this.visibleView = 'search';
    this.previousView = 'search';
    this.isLoading = false;
    this.page = 1;
  }

  get savedQueries(): MARCQuery[] {
    return this.savedQueriesSubject.value;
  }

  processSelectedQuery(query: any) {
    this.searchedQuery = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      base: 'Všechny báze',
      library: 'mzk',
      aggregation1: new MarcAggregation('agg-1', '', '', false),
      aggregation2: new MarcAggregation('agg-2', '', '', false),
      aggregation3: new MarcAggregation('agg-3', '', '', false),
      tableFields: [],
      modifiedAfterSearch: false
    };

    this.itemsPerPage = 50;
    this.query = query;
    this.aggResults = [];
    this.results = [];

    const maxGroupId = Math.max(
      ...query.groups.map((group: MARCGroup) => Number(group.id.split('-').pop()) || 0),
      0
    );

    const maxFieldId = Math.max(
      ...query.groups.flatMap((group: MARCGroup) => group.fields.map((field: MARCField) => Number(field.id.split('-').pop()) || 0)),
      0
    );

    const maxRuleId = Math.max(
      ...query.groups.flatMap((group: MARCGroup) =>
        group.fields.flatMap((field: MARCField) =>
          field.rules.map((rule: MarcRule) => Number(rule.id.split('-').pop()) || 0)
        )
      ),
      0
    );

    [query.aggregation1, query.aggregation2, query.aggregation3].forEach((aggregation: MarcAggregation) => {
      if (aggregation?.fieldCode) {
        aggregation.userSelected = true;
      }
    });

    this.visibleView = 'search';

    this.idGroupCounter = maxGroupId + 1;
    this.idRuleCounter = maxRuleId + 1;
    this.idFieldCounter = maxFieldId + 1;
  }


  generateFieldUniqueId(): string {
    this.idFieldCounter++;
    return `field-${this.idFieldCounter}`;
  }

  generateRuleUniqueId(): string {
    this.idRuleCounter++;
    return `rule-${this.idRuleCounter}`;
  }

  generateGroupUniqueId(): string {
    this.idGroupCounter++;
    return `group-${this.idGroupCounter}`;
  }

  onViewChange(viewswitch: 'name' | 'code') {
    if (viewswitch === 'name') {
      LocalStorage.setBoolProperty('showCodes', false);
      this.showCodes = false;
    } else {
      LocalStorage.setBoolProperty('showCodes', true);
      this.showCodes = true;
    }

  }

  getDropdownGroupItemsList(groupCode: string): StructuredDropdownGroup[] {
    const group = this.structuredAllFields.find(g => g.groupCode === groupCode);

    if (!group) {
      const isDataField = Number(groupCode) >= 100;

      if (isDataField) {
        return [{
          groupTitle: groupCode,
          groupCode: groupCode,
          groupItems: [
            {
              groupItemTitle: 'indikátor 1',
              groupItemCode: 'ind_1',
              iconLeft: ''
            },
            {
              groupItemTitle: 'indikátor 2',
              groupItemCode: 'ind_2',
              iconLeft: ''
            }
          ]
        }];
      }
      return [];
    }

    const isDataField = Number(groupCode) >= 100;

    const extendedGroupItems: StructuredDropdownItem[] = [...group.groupItems];

    if (isDataField) {
      extendedGroupItems.push(
        {
          groupItemTitle: 'indikátor 1',
          groupItemCode: 'ind_1',
          iconLeft: ''
        },
        {
          groupItemTitle: 'indikátor 2',
          groupItemCode: 'ind_2',
          iconLeft: ''
        }
      );
    }

    return [{
      ...group,
      groupItems: extendedGroupItems
    }];
  }


  loadLibrariesWithBases(): void {
    this.api.getLibrariesWithBasesViaAggregation().pipe(
      tap(librariesWithBases => {
        const ALL_BASES = 'Všechny báze';

        // 1) Ulož + seřaď názvy knihoven abecedně
        this.librariesWithBases = librariesWithBases;
        this.libraries = Object.keys(librariesWithBases)
          .sort((a, b) => a.localeCompare(b, 'cs', { sensitivity: 'base' }));

        // 2) Seřaď báze pro každou knihovnu (ALL_BASES vždy na 1. místě pokud má smysl)
        this.libraries.forEach(library => {
          // vezmi báze, odstraň případné ALL_BASES (kdyby už přišel z backendu), a seřaď
          const sorted = (this.librariesWithBases[library] || [])
            .filter(b => b !== ALL_BASES)
            .sort((a, b) => a.localeCompare(b, 'cs', { sensitivity: 'base' }));

          // pokud má knihovna více než 2 báze, přidej ALL_BASES na začátek
          if (sorted.length > 2) {
            sorted.unshift(ALL_BASES);
          }

          this.librariesWithBases[library] = sorted;
        });

        // 3) Obnov předvolby/počáteční výběr
        const savedLibrary = LocalStorage.getStringProperty('selectedLibrary');
        const savedBase = LocalStorage.getStringProperty('selectedBase');

        this.query.library = (savedLibrary && this.libraries.includes(savedLibrary))
          ? savedLibrary
          : this.libraries[0];

        this.bases = this.librariesWithBases[this.query.library] || [];

        if (this.bases.length > 1) {
          this.query.base = (savedBase && this.bases.includes(savedBase))
            ? savedBase
            : this.bases[0];
        } else if (this.bases.length === 1) {
          this.query.base = this.bases[0];
        } else {
          this.query.base = ALL_BASES;
        }
      }),
      catchError(error => {
        console.error('Chyba při načítání knihoven a bází:', error);
        return of({});
      })
    ).subscribe();
  }



  changeLibrary(library: string): void {
    this.query.library = library;
    this.bases = this.librariesWithBases[library] || [];

    LocalStorage.setStringProperty('selectedLibrary', library);

    if (this.bases.length > 1) {
      this.query.base = this.bases[0];
      LocalStorage.setStringProperty('selectedBase', this.query.base);
    } else if (this.bases.length === 1) {
      this.query.base = this.bases[0];
    } else {
      this.query.base = 'Všechny báze';
    }
  }


  changeBase(base: string): void {
    this.query.base = base;
    LocalStorage.setStringProperty('selectedBase', base);
  }

  private generateStructuredDropdownValues(): void {
    const dataGroups = this.marcTranslateService.generateStructuredGroups(this.dataCodes);
    const controlGroups = this.marcTranslateService.generateStructuredGroups(this.controlCodes);

    this.structuredDataFields = dataGroups;
    this.structuredAllFields = [...dataGroups, ...controlGroups];
  }


  setResults(results: any[]): void {
    this.results = results;
    this.showResultsSubject.next(true);
  }

  setAggResults(results: any[]): void {
    this.aggResults = results;
    this.showResultsSubject.next(true);
  }

  getResults() {
    return this.results;
  }

  setCurrentIndex(index: number) {
    this.currentIndex = index;
  }

  getCurrentIndex() {
    return this.currentIndex;
  }

  getCurrentRecord() {
    return this.results[this.currentIndex - this.searchFrom()];
  }

  navigate(direction: 'previous' | 'next') {
    if (direction === 'previous' && this.currentIndex > 0) {
      this.currentIndex--;
    } else if (direction === 'next' && this.currentIndex < this.results.length - 1) {
      this.currentIndex++;
    }
  }

  backToAgg() {
    this.visibleView = 'agg';
  }

  private loadedAggPages(): number {
    return Math.ceil(this.aggResults.length / this.itemsPerPageAgg) || 1;
  }

  canGoRightInAgg(): boolean {
    const loaded = this.loadedAggPages();
    if (this.pageAgg < loaded) return true;
    return this.hasMoreAgg();
  }

  refreshSavedMarcQueries(): Observable<MARCQuery[]> {
    return this.api.getSavedQueries().pipe(
      map((all: any[]) => all.filter(q => String(q.type ?? '').trim().toLowerCase() === 'marc')),
      map(MARCQuery.fromJsonArray),
      tap(list => {
        this.savedQueriesSubject.next(list);
        this.queriesLoadedSubject.next(true);
      })
    );
  }

  addSavedQueryFromServer(raw: any): void {
    // if (!raw) return;
    // const { type, label } = this.stripTypePrefix(raw.label);
    // if ((type || '').toLowerCase() !== 'kramerius') return; // ignoruj jiné typy

    // // připrav objekt pro náš model (fromJson snese string i objekt v `query`)
    // const normalized = {
    //   id: raw.id,
    //   created: raw.created,
    //   lastModified: raw.last_modified ?? raw.lastModified,
    //   label,
    //   query: raw.query
    // };

    // const item = KrameriusQuery.fromJson(normalized);
    // const list = this.savedQueriesSubject.getValue();
    // const idx = list.findIndex(q => q.id === item.id);

    // const next = [...list];
    // if (idx >= 0) next[idx] = item;      // update
    // else next.unshift(item);             // insert navrch (řazení si stejně řešíš ve UI)

    // this.savedQueriesSubject.next(next);
  }


  getSavedMarcQueries(): Observable<MARCQuery[]> {
    return this.refreshSavedMarcQueries();
  }

  pushNewQuery(q: MARCQuery) {
    this.savedQueriesSubject.next([q, ...this.savedQueriesSubject.value]);
  }


  selectSavedQuery(queryId: any) {
    const selectedQuery = this.savedQueriesSubject.getValue().find(q => q.id === queryId);

    if (selectedQuery) {
      const deepCopiedQuery = this.deepCopyQuery(selectedQuery);
      this.savedQuerySelected.emit(deepCopiedQuery);
    } else {
      alert('Dotaz nebyl nalezen.');
    }
  }

  setQueryFromTemplate(template: MARCQuery) {
    const copy = this.deepCopyQuery(template);
    this.processSelectedQuery(copy);
  }

  calculateRowCount(buckets: any[]): number {
    let rowCount = 0;

    buckets.forEach(bucket => {
      if (bucket.buckets && bucket.buckets.length > 0) {
        // Rekurzivně počítáme počet řádků ve vnořených buckets
        rowCount += this.calculateRowCount(bucket.buckets);
      } else {
        // Pokud jsou vnořené buckety prázdné nebo neexistují, přidáme 1 řádek
        rowCount += 1;
      }
    });

    return rowCount;
  }




  private handleError(error: any): Observable<never> {
    this.isLoading = false;

    switch (error.status) {
      case 400:
        console.error("Incorrect input data provided:", error.message);
        alert("Nesprávná data. Zkontrolujte, prosím, svůj dotaz.");
        break;

      case 403:
        console.error("Invalid or missing credentials or permission denied:", error.message);
        alert("Nedostatečná oprávnění. Ujistěte se, že máte správný přístup.");
        break;

      case 500:
        console.error("Internal server error:", error.message);
        alert("Interní chyba serveru. Zkuste to prosím později.");
        break;

      case 201:
        console.log("Response from Elasticsearch:", error.message);
        alert("Elasticsearch odpověděl, ale vyžádaná data nejsou k dispozici.");
        break;

      default:
        console.error("Unknown error occurred:", error.message);
        alert("Nastala neočekávaná chyba. Kontaktujte podporu.");
        break;
    }

    return throwError(() => new Error("Request failed with status: " + error.status));
  }

  private processAggregation(
    aggregationData: any,
    aggKeys: string[],
    depth = 0,
    parentKeyValues: { [key: string]: string } = {}
  ): AggregationTableData[] {
    const rows: AggregationTableData[] = [];

    if (!aggregationData || depth >= aggKeys.length) return rows;

    const currentKey = aggKeys[depth];
    const nestedKey = currentKey.split('.')[0] + '_nested';
    const reverseKey = 'to_root';

    const tryPaths = [
      [nestedKey, currentKey],
      [reverseKey, nestedKey, currentKey],
      [currentKey]
    ];

    let currentAgg: any = null;

    for (const path of tryPaths) {
      let tmp = aggregationData;
      for (const part of path) {
        if (tmp?.[part]) {
          tmp = tmp[part];
        } else {
          tmp = null;
          break;
        }
      }
      if (tmp?.buckets) {
        currentAgg = tmp;
        break;
      }
    }

    if (!currentAgg?.buckets) return rows;

    currentAgg.buckets.forEach((bucket: any) => {
      const currentKeyValues = { ...parentKeyValues, [currentKey]: bucket.key };

      if (depth < aggKeys.length - 1) {
        rows.push(...this.processAggregation(bucket, aggKeys, depth + 1, currentKeyValues));
      } else {
        const docCount = bucket.to_root?.doc_count ?? bucket.doc_count;

        rows.push({
          keyValuePairs: currentKeyValues,
          count: docCount
        });
      }
    });

    return rows;
  }





  sortTableFields(tableFields: string[]): string[] {
    const cf001 = tableFields.includes('cf_001') ? ['cf_001'] : [];
    const df245a = tableFields.includes('df_245.a') ? ['df_245.a'] : [];
    const df856u = tableFields.includes('df_856.u') ? ['df_856.u'] : [];

    const otherFields = tableFields.filter(field => !['cf_001', 'df_245.a', 'df_856.u'].includes(field));

    return [...cf001, ...df245a, ...otherFields, ...df856u];
  }


  sortAggTable(): void {
    if (this.sortAggField === 'count') {
      this.aggResults.sort((a, b) => {
        const fieldA = a.count;
        const fieldB = b.count;

        if (this.sortAggOrder === 'asc') {
          return fieldA > fieldB ? 1 : fieldA < fieldB ? -1 : 0;
        } else {
          return fieldA < fieldB ? 1 : fieldA > fieldB ? -1 : 0;
        }
      });
    }
    else {
      this.aggResults.sort((a, b) => {
        const fieldA = a.keyValuePairs[this.sortAggField];
        const fieldB = b.keyValuePairs[this.sortAggField];

        if (this.sortAggOrder === 'asc') {
          return fieldA > fieldB ? 1 : fieldA < fieldB ? -1 : 0;
        } else {
          return fieldA < fieldB ? 1 : fieldA > fieldB ? -1 : 0;
        }
      });
    }
  }



  // searchInAggAfterPageChanged(aggKey: string, index: number): Observable<any> {
  //   this.showResults = false;
  //   this.showAggResults = false;
  //   this.isLoading = true;


  //   const requestQuery = this.deepCopyQuery(this.searchedQuery);
  //   requestQuery.aggregation = undefined;

  //   return this.api.search(requestQuery, this.sortFieldFullCode, this.sortOrder, this.searchedNewRule, this.itemsPerPage, this.searchFrom()).pipe(
  //     tap(response => {
  //       this.isLoading = false
  //       this.currentAggResultIndex = index;
  //       this.results = response.hits.hits;
  //       this.resultsCount = response.hits.total.value;
  //       this.showResults = true;
  //       this.showAggResults = false;
  //       this.showBackToAggResults = true;
  //       return;
  //     })
  //   );
  // }




  deepCopyQuery(query: MARCQuery): MARCQuery {
    return new MARCQuery(
      query.id,
      query.created,
      query.lastModified,
      query.label,
      query.groups.map(group => new MARCGroup(
        group.id,
        group.fields.map(field => new MARCField(
          field.id,
          field.fieldCode,
          field.fieldUserSelected,
          field.rules.map(rule => new MarcRule(
            rule.id,
            rule.subfieldCode,
            rule.comparison,
            rule.input,
            rule.subfieldUserSelected,
            rule.expanded
          ))
        )),
        group.operator
      )),
      query.operator,
      query.base,
      query.library,
      new MarcAggregation(
        query.aggregation1.id,
        query.aggregation1.fieldCode,
        query.aggregation1.subfieldCode,
        query.aggregation1.userSelected
      ),
      new MarcAggregation(
        query.aggregation2.id,
        query.aggregation2.fieldCode,
        query.aggregation2.subfieldCode,
        query.aggregation2.userSelected
      ),
      new MarcAggregation(
        query.aggregation3.id,
        query.aggregation3.fieldCode,
        query.aggregation3.subfieldCode,
        query.aggregation3.userSelected
      ),
      [...(query.tableFields || [])],
      false
    );
  }



  searchFrom(): number {
    return (this.page - 1) * this.itemsPerPage;
  }

}


export type MarcVisibleView = 'search' | 'agg' | 'results';
