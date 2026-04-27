import { Injectable } from '@angular/core';
import { MarcRule, MARCQuery, MARCField, MARCGroup, MarcAggregation, BaseOption, MarcQuantifierType } from '../models/marc-query.model';
import { MarcApiService } from './marc-api.service';
import { BehaviorSubject, Observable, catchError, of, tap, throwError } from 'rxjs';
import { MARCTranslateService } from './marc-translate.service';
import { AggregationTableData } from '../models/marc-aggregation-table-data.model';
import { LocalStorage } from '../utils/local-storage.service';
import { determineFieldType, } from '../utils/marc-utils';
import { StructuredDropdownGroup, StructuredDropdownItem } from '../models/structured-dropdown-group.model';
import { FilteredResult } from '../models/marc-data.model';
import { TranslateService } from '@ngx-translate/core';
import { MarcLibrariesService } from './marc-libraries.service';
import { SaveQueryService } from './save-query.service';

@Injectable({
  providedIn: 'root'
})
export class MarcSearchService {

  readonly ALL_BASE_CODE = 'ALL';
  readonly ALL_BASE_LABEL = 'Všechny báze';

  readonly ES_MAX_RESULT_WINDOW = 50000;

  readonly LS_SELECTED_BASE_CODES = 'selectedBaseCodes';
  readonly LS_BASES_MULTI_ENABLED = 'basesMultiEnabled';

  readonly LS_SELECTED_BASE_CODES_BY_LIBRARY = 'selectedBaseCodesByLibrary';

  private lastRequestId = 0;

  librariesWithBases: { [library: string]: string[] } = {};
  libraries: string[] = [];
  bases: BaseOption[] = [];

  librariesWithBasesAll: Record<string, string[]> = {};


  private librariesWithBasesLoadedSubject = new BehaviorSubject<boolean>(false);
  librariesWithBasesLoaded$ = this.librariesWithBasesLoadedSubject.asObservable();


  private showResultsSubject = new BehaviorSubject<boolean>(false);
  showResults$ = this.showResultsSubject.asObservable();
  visibleView: MarcVisibleView = 'search';
  previousView: MarcVisibleView = 'search';

  showCodes: boolean = false;
  basesMultiEnabled = false;
  visibleAggsCount: number = 0;

  results: any[] = [];
  resultsCount: number = 0;
  aggResultsCount: number = 0;
  isLoading = false;
  tableRecordsError: string | null = null;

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
  originAggPageSize = 100;

  itemsPerPage = 100;
  page = 1;

  itemsPerPageAgg = 100;
  pageAgg = 1;

  jsonData: any;

  sortFieldFullCode: string = '';
  sortOrder: 'asc' | 'desc' | undefined;

  splitByFullCode: string = '';
  showFullUrl: boolean = false;

  activeSavedQueryId: string | null = null;
  activeSavedQueryLabel: string | null = null;

  public isKeyboardEnabled: boolean = localStorage.getItem('marcKeyboardEnabled') !== 'false';

  private idRuleCounter = 0;
  private idGroupCounter = 0;
  private idFieldCounter = 0;


  query: MARCQuery = {
    id: 'new-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    bases: [],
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
    bases: [],
    library: 'mzk',
    aggregation1: new MarcAggregation('agg-1', '', '', false),
    aggregation2: new MarcAggregation('agg-2', '', '', false),
    aggregation3: new MarcAggregation('agg-3', '', '', false),
    tableFields: [],
    modifiedAfterSearch: false
  };

  queryForSaving: MARCQuery = {
    id: 'new-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    bases: [],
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
  structuredAggFields: StructuredDropdownGroup[] = [];
  structuredAllFields: StructuredDropdownGroup[] = [];
  structuredAllFieldsWithBase: StructuredDropdownGroup[] = [];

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

  quantifierOptions: { value: MarcQuantifierType; label: string }[] = [
    { value: 'at-least-one', label: 'marcSearch.quantifier.at_least_one' },
    { value: 'greater-than', label: 'marcSearch.quantifier.greater_than' },
    { value: 'less-than', label: 'marcSearch.quantifier.less_than' },
    { value: 'exactly', label: 'marcSearch.quantifier.exactly' },
  ];

  quantifierValues: MarcQuantifierType[] = this.quantifierOptions.map(o => o.value);

  displayQuantifier = (value: MarcQuantifierType | undefined): string => {
    const opt = this.quantifierOptions.find(o => o.value === value);
    if (!opt) return '';
    return this.translate.instant(opt.label);
  };

  private dataCodes = [
    { field: '015', subfields: ['a', 'z'] },
    { field: '020', subfields: ['a', 'z'] },
    { field: '100', subfields: ['a', 'd', '4', '7'] },
    { field: '245', subfields: ['a', 'b', 'n', 'p'] },
    { field: '260', subfields: ['a', 'b', 'c'] },
    { field: '264', subfields: ['a', 'b', 'c'] },
    { field: '600', subfields: ['a'] },
    { field: '610', subfields: ['a'] },
    { field: '648', subfields: ['a'] },
    { field: '650', subfields: ['a'] },
    { field: '651', subfields: ['a'] },
    { field: '655', subfields: ['a'] },
    { field: '700', subfields: ['a', 'd', '4', '7'] },
    { field: 'Z30', subfields: ['6'] },
    { field: '856', subfields: ['u', 'y', 'z'] },
    { field: '910', subfields: ['a', 'b'] }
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

  constructor(
    private api: MarcApiService,
    private marcTranslateService: MARCTranslateService,
    private translate: TranslateService,
    private marcLibrariesService: MarcLibrariesService,
    private saveQueryService: SaveQueryService

  ) {
    this.generateStructuredDropdownValues();
    this.query.tableFields = this.tableFieldFullCodes;
    this.searchedQuery.tableFields = this.tableFieldFullCodes;
  }

  private handleError(error: any) {
    console.error(error);

    this.isLoading = false;
    this.tableRecordsError = this.buildErrorMessage(error);
    this.results = [];
    this.resultsCount = 0;
    this.aggResults = [];
    this.aggResultsCount = 0;

    return throwError(() => error);
  }

  private buildErrorMessage(error: any): string {
    if (!error) {
      return 'Neznámá chyba.';
    }

    const status: number | undefined = error.status;

    if (status === 403) {
      return 'Neplatné nebo chybějící přihlašovací údaje, nebo nemáte oprávnění k této operaci.';
    }

    if (status === 500) {
      return 'Došlo k interní chybě serveru. Zkuste to prosím znovu později. Pokud problém přetrvává, kontaktujte správce.';
    }

    if (status === 0) {
      return 'Server není dostupný. Zkontrolujte prosím připojení k internetu nebo to zkuste později.';
    }

    // Elasticsearch reason (root_cause → detailnější)
    const esRootReason =
      error?.error?.error?.root_cause?.[0]?.reason as string | undefined;

    if (esRootReason) {
      return esRootReason;
    }

    // Fallback na méně detailní ES reason
    const esReason = error?.error?.error?.reason as string | undefined;
    if (esReason) {
      return esReason;
    }

    return 'Došlo k chybě při načítání výsledků.';
  }



  search(searchVisibleQuery = true): Observable<any> {
    this.aggResults = [];
    this.results = [];
    this.tableRecordsError = null;
    this.isLoading = true;

    const requestId = ++this.lastRequestId;

    if (searchVisibleQuery) {
      this.query.modifiedAfterSearch = false;
    }

    this.queryForSaving = searchVisibleQuery
      ? this.deepCopyQuery(this.query)
      : this.deepCopyQuery(this.searchedQuery);

    let requestQuery = searchVisibleQuery
      ? this.normalizeIndicatorsForSearch(this.query)
      : this.normalizeIndicatorsForSearch(this.searchedQuery);

    const validAggregations = [requestQuery.aggregation1, requestQuery.aggregation2, requestQuery.aggregation3]
      .filter(agg => {
        if (!agg || !agg.userSelected || !agg.fieldCode?.trim()) return false;
        const type = determineFieldType(agg.fieldCode);
        if (type === 'df' && !agg.subfieldCode?.trim()) return false;
        return true;
      });

    requestQuery.groups = requestQuery.groups
      .map(g => {
        const ng = new MARCGroup(
          g.id,
          g.fields
            .map(f => new MARCField(
              f.id,
              f.fieldCode,
              f.fieldUserSelected,
              f.rules.filter(r => !r.disabled),
              f.quantifierType,
              f.quantifierValue ?? null
            ))
            .filter(f => f.rules.length > 0),
          g.operator,
          g.isQuantifierGroup ?? false
        );

        ng.operator = ng.fields.length > 1 ? g.operator : undefined;
        return ng;
      })
      .filter(g => g.fields.length > 0);


    requestQuery.operator = requestQuery.groups.length > 1 ? requestQuery.operator : undefined;

    requestQuery.groups.forEach(group => {
      group.fields.forEach(field => {
        field.rules.forEach(rule => {
          const fieldType = (determineFieldType(field.fieldCode));
          let fullCode = fieldType + '_' + field.fieldCode + (rule.subfieldCode ? ('.' + rule.subfieldCode) : '');

          if (field.fieldCode === 'LDR' || field.fieldCode === 'LEADER') {
            const suf = rule.subfieldCode ? '.' + rule.subfieldCode : '';
            fullCode = field.fieldCode + suf;
          }

          if (fieldType === 'df' &&
            !!rule.subfieldCode &&
            !requestQuery.tableFields.includes(fullCode) &&
            field.fieldUserSelected
          ) {
            requestQuery.tableFields.push(fullCode);
          }
        });
      });
    });

    requestQuery.tableFields = this.sortTableFields(requestQuery.tableFields);
    this.queryForSaving.tableFields = this.sortTableFields(requestQuery.tableFields);

    if (searchVisibleQuery) {

      const label = this.historyLabelNow();
      this.saveQueryService.saveQuery(label, 'marc-history', this.queryForSaving).pipe(
        catchError(() => of(null))
      ).subscribe();

      this.searchedQuery = this.deepCopyQuery(requestQuery);
      this.searchedAggKeys = validAggregations.map(agg => {
        const isLeader = agg.fieldCode.toUpperCase() === 'LDR' || agg.fieldCode.toUpperCase() === 'LEADER';
        if (isLeader) return 'leader';

        const type = determineFieldType(agg.fieldCode);
        if (type === 'cf') {
          return `cf_${agg.fieldCode}`;
        } else {
          return `df_${agg.fieldCode}.${agg.subfieldCode}`;
        }
      });
      this.previousView = this.visibleView;

      if (validAggregations.length === 0) {
        this.visibleView = 'results';
      } else {
        this.visibleView = 'agg';
      }
    }

    console.log(requestQuery);


    if (this.visibleView === 'agg') {
      const searchedAggKeys = this.searchedAggKeys;

      const limitAgg = this.pageAgg * this.itemsPerPageAgg;

      return this.api.search(requestQuery, '_count', this.sortAggOrder, true, limitAgg, 0).pipe(
        tap(response => {

          if (requestId !== this.lastRequestId) {
            return;
          }
          if (response.aggregations) {
            const processedRows = this.processAggregation(response.aggregations, searchedAggKeys);

            this.aggResults = processedRows;
            this.aggReachedEnd = processedRows.length < limitAgg;

            this.sortAggField = 'count';
            this.sortAggOrder = 'desc';
            this.sortAggTable();
            // this.showResultsSubject.next(true);
            this.isLoading = false;
          } else {
            this.setResults(response.hits.hits);
            this.resultsCount = response.hits.total.value;
            this.visibleView === 'results';
            this.isLoading = false;
          }
        }),
        catchError((error) => {
          this.handleError(error);
          this.isLoading = false;
          return error;
        })
      );
    }

    else {
      const maxWindow = this.ES_MAX_RESULT_WINDOW;
      const from = this.searchFrom();
      let size = this.itemsPerPage;

      if (from >= maxWindow) {
        this.isLoading = false;
        this.tableRecordsError = `Lze zobrazit pouze prvních ${maxWindow.toLocaleString('cs-CZ')} záznamů.`;
        return of(null);
      }

      if (from + size > maxWindow) {
        size = maxWindow - from;
      }


      return this.api.search(
        requestQuery,
        this.sortFieldFullCode || undefined,
        this.sortOrder,
        false,
        size,
        from
      ).pipe(
        tap(response => {
          if (requestId !== this.lastRequestId) {
            return;
          }
          this.isLoading = false;
          this.setResults(response.hits.hits);
          this.resultsCount = response.hits.total.value;
        }),
        catchError(error => this.handleError(error))
      );
    }

  }

  clearActiveSavedQuery() {
    this.activeSavedQueryId = null;
    this.activeSavedQueryLabel = null;
  }

  private extractIndicatorValue(raw: string | null | undefined): string {
    if (!raw) return '';
    const m = raw.trim().match(/^(\d)/);
    return m ? m[1] : raw.trim();
  }

  private normalizeIndicatorsForSearch(query: MARCQuery): MARCQuery {
    const q = this.deepCopyQuery(query);

    q.groups.forEach(group => {
      group.fields.forEach(field => {
        field.rules.forEach(rule => {
          if (rule.subfieldCode?.startsWith('ind') && rule.input) {
            rule.input = this.extractIndicatorValue(rule.input);
          }
        });
      });
    });

    return q;
  }



  getWindowCap(): number {
    if (!this.resultsCount) {
      return 0;
    }
    return Math.min(this.resultsCount, this.ES_MAX_RESULT_WINDOW);
  }

  getPaginatorTotal(): number {
    return this.getWindowCap();
  }

  getDisplayFrom(): number {
    if (!this.resultsCount) return 0;
    return this.searchFrom() + 1;
  }

  getDisplayTo(): number {
    if (!this.resultsCount) return 0;
    const windowCap = this.getWindowCap();
    const theoreticalEnd = this.searchFrom() + this.itemsPerPage;
    return Math.min(windowCap, theoreticalEnd);
  }

  private loadStoredBaseCodes(library?: string): string[] {
    if (library) {
      const perLib = this.loadStoredBaseCodesForLibrary(library);
      if (perLib.length) return perLib;
    }

    const raw = LocalStorage.getStringProperty(this.LS_SELECTED_BASE_CODES);
    if (raw) {
      try {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return MARCQuery.normalizeBases(arr);
      } catch { }
    }

    const legacy = MARCQuery.normalizeBase(LocalStorage.getStringProperty('selectedBaseCode'));
    return legacy ? [legacy] : [];
  }


  private loadBasesMap(): Record<string, string[]> {
    const raw = LocalStorage.getStringProperty(this.LS_SELECTED_BASE_CODES_BY_LIBRARY);
    if (!raw) return {};
    try {
      const obj = JSON.parse(raw);
      if (obj && typeof obj === 'object') return obj;
    } catch { }
    return {};
  }

  private saveBasesMap(map: Record<string, string[]>): void {
    LocalStorage.setStringProperty(this.LS_SELECTED_BASE_CODES_BY_LIBRARY, JSON.stringify(map || {}));
  }

  private loadStoredBaseCodesForLibrary(library: string): string[] {
    const lib = this.normalizeLibrary(library);
    if (!lib) return [];
    const map = this.loadBasesMap();
    const arr = map[lib];
    return Array.isArray(arr) ? MARCQuery.normalizeBases(arr) : [];
  }

  private persistBaseCodesForLibrary(library: string, codes: string[]): void {
    const lib = this.normalizeLibrary(library);
    if (!lib) return;

    const uniq: string[] = [];
    for (const c of (codes || [])) {
      const norm = MARCQuery.normalizeBase(c);
      if (!norm) continue;
      if (!uniq.includes(norm)) uniq.push(norm);
    }

    const map = this.loadBasesMap();
    map[lib] = uniq;
    this.saveBasesMap(map);
  }

  private persistBaseCodes(codes: string[]): void {
    const arr = codes || [];

    LocalStorage.setStringProperty(this.LS_SELECTED_BASE_CODES, JSON.stringify(arr));
    LocalStorage.setStringProperty('selectedBaseCode', (arr?.[0] ?? ''));

    this.persistBaseCodesForLibrary(this.query.library, arr);
  }


  setBasesMultiEnabled(val: boolean): void {
    LocalStorage.setBoolProperty(this.LS_BASES_MULTI_ENABLED, !!val);
  }

  getBasesMultiEnabled(): boolean {
    return !!LocalStorage.getBoolProperty(this.LS_BASES_MULTI_ENABLED);
  }


  // searchPredefined(searchVisibleQuery = true): Observable<any> {
  //   this.visibleView = 'results';
  //   this.isLoading = true;
  //   this.itemsPerPage = 1000;

  //   // return this.api.searchRecordsWithMoreThanNSecondaryAuthors(2, this.itemsPerPage).pipe(
  //   //   tap(response => {
  //   //     this.isLoading = false;
  //   //     this.setResults(response.hits.hits);
  //   //     this.resultsCount = response.hits.total.value;
  //   //   }),
  //   //   catchError(error => this.handleError(error))
  //   // );

  //   // return this.api.searchRecordsWithExactlyTwoSecondaryAuthors(this.itemsPerPage).pipe(
  //   //   tap(response => {
  //   //     this.isLoading = false;
  //   //     this.setResults(response.hits.hits);
  //   //     this.resultsCount = response.hits.total.value;
  //   //   }),
  //   //   catchError(error => this.handleError(error))
  //   // );

  //   // return this.api.searchTwoScriptScoreOR('A', this.itemsPerPage).pipe(
  //   //   tap(response => {
  //   //     this.isLoading = false;
  //   //     this.setResults(response.hits.hits);
  //   //     this.resultsCount = response.hits.total.value;
  //   //   }),
  //   //   catchError(error => this.handleError(error))
  //   // );

  //   // return this.api.searchQuantifiedComplexExample('A', this.itemsPerPage).pipe(
  //   //   tap(response => {
  //   //     this.isLoading = false;
  //   //     this.setResults(response.hits.hits);
  //   //     this.resultsCount = response.hits.total.value;
  //   //   }),
  //   //   catchError(error => this.handleError(error))
  //   // );
  //   // return this.api.searchSourceDebug().pipe(
  //   //   tap(response => {
  //   //     this.isLoading = false;
  //   //     this.setResults(response.hits.hits);
  //   //     this.resultsCount = response.hits.total.value;
  //   //   }),
  //   //   catchError(error => this.handleError(error))
  //   // );

  //   // return this.api.searchAllAuthorsStartWithQuery('X', this.itemsPerPage).pipe(
  //   //   tap(response => {
  //   //     this.isLoading = false;
  //   //     this.setResults(response.hits.hits);
  //   //     this.resultsCount = response.hits.total.value;
  //   //   }),
  //   //   catchError(error => this.handleError(error))
  //   // );

  // }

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


  private historyLabelNow(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  getGlobalIndexForAggRow(row: AggregationTableData): number {
    const idx = this.aggResults.indexOf(row);
    if (idx >= 0) return idx;
    const want = this.getAggOptionLabel(row);
    return this.aggResults.findIndex(r => this.getAggOptionLabel(r) === want);
  }

  lookupBaseLabel(code: string) {
    if (MARCQuery.normalizeBase(code) === this.ALL_BASE_CODE) return this.ALL_BASE_LABEL;
    return this.bases.find(b => b.code === code)?.label ?? code;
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

  searchInAgg(row: AggregationTableData, index: number): Observable<any> {
    this.searchInAggValues = [];
    this.isLoading = true;
    this.visibleView = 'results';
    this.previousView = 'agg';
    this.searchedQuery.modifiedAfterSearch = false;

    const requestId = ++this.lastRequestId;

    const requestQuery = this.deepCopyQuery(this.searchedQuery);

    const aggregations = [requestQuery.aggregation1, requestQuery.aggregation2, requestQuery.aggregation3];
    const validAggregations = aggregations.filter(agg => {
      if (!agg || !agg.userSelected || !agg.fieldCode?.trim()) return false;
      const type = determineFieldType(agg.fieldCode);
      if (type === 'df' && !agg.subfieldCode?.trim()) return false;
      return true;
    });

    const aggFields: MARCField[] = [];

    for (const agg of validAggregations) {
      const isLeader = agg.fieldCode.toUpperCase() === 'LDR' || agg.fieldCode.toUpperCase() === 'LEADER';
      const type = determineFieldType(agg.fieldCode);

      let fullCode = '';
      let tableFieldKey = '';

      if (isLeader) {
        fullCode = 'leader';
        tableFieldKey = 'leader';
      } else if (type === 'cf') {
        fullCode = agg.fieldCode;
        tableFieldKey = `cf_${agg.fieldCode}`;
      } else {
        fullCode = `${agg.fieldCode}.${agg.subfieldCode}`;
        tableFieldKey = `df_${fullCode}`;
      }

      const value = row.keyValuePairs[tableFieldKey];

      this.searchInAggValues.push(value);

      const comparison: 'equals' | 'not-equals' = value && value !== 'N/A' ? 'equals' : 'not-equals';

      const exactMatchValue = (value && value !== 'N/A') ? `"${value}"` : '';

      const rule = new MarcRule(
        `agg-rule-${agg.id}`,
        agg.subfieldCode || '',
        comparison,
        exactMatchValue,
        false
      );

      let existingField = aggFields.find(f => f.fieldCode === agg.fieldCode);

      if (existingField) {
        existingField.rules.push(rule);
      } else {
        const newField = new MARCField(
          `agg-field-${agg.id}`,
          agg.fieldCode,
          true,
          [rule]
        );
        aggFields.push(newField);
      }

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

          if (requestId !== this.lastRequestId) {
            return;
          }
          this.currentAggResultIndex = index;
          this.currentAggResultRow = row;
          this.setResults(response.hits.hits);
          this.resultsCount = response.hits.total.value;

          this.isLoading = false;
        }),
        catchError(error => this.handleError(error))
      );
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

  onPageChanged(page: number): Observable<any> {
    this.page = page;

    if (this.visibleView === 'results' && this.previousView === 'agg') {
      return this.searchInAgg(this.currentAggResultRow, this.currentAggResultIndex);
    } else {
      return this.search(false);
    }
  }

  public toggleKeyboard(): void {
    this.isKeyboardEnabled = !this.isKeyboardEnabled;
    localStorage.setItem('marcKeyboardEnabled', String(this.isKeyboardEnabled));
  }

  setVisibleView(next: 'search' | 'agg' | 'results'): void {
    if (next === 'results' && this.visibleView !== 'results') {
      this.previousView = this.visibleView;
    }
    this.visibleView = next;
    if (this.visibleView === 'search') {
      this.itemsPerPage = 100;
      this.itemsPerPageAgg = 100;
    }
  }

  resetData(): void {
    const preservedLibrary = this.normalizeLibrary(LocalStorage.getStringProperty('selectedLibrary') || 'mzk');
    const preservedBases = this.loadStoredBaseCodes(preservedLibrary);

    this.query = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      bases: preservedBases,
      library: preservedLibrary,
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
      bases: preservedBases,
      library: preservedLibrary,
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
    this.visibleAggsCount = 0;
  }


  processSelectedQuery(query: any) {
    this.searchedQuery = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      bases: [],
      library: 'mzk',
      aggregation1: new MarcAggregation('agg-1', '', '', false),
      aggregation2: new MarcAggregation('agg-2', '', '', false),
      aggregation3: new MarcAggregation('agg-3', '', '', false),
      tableFields: [],
      modifiedAfterSearch: false
    };

    this.itemsPerPage = 50;

    const q = this.deepCopyQuery(query);
    let count = 0;
    if (q.aggregation1?.fieldCode) count = 1;
    if (q.aggregation2?.fieldCode) count = 2;
    if (q.aggregation3?.fieldCode) count = 3;

    this.visibleAggsCount = count;

    this.changeLibrary(q.library, { persistLibrary: true, persistBase: false });
    const incomingBases = Array.isArray((q as any).bases) ? (q as any).bases : (q as any).base;
    const normalized = MARCQuery.normalizeBases(incomingBases);

    const available = new Set(this.bases.map(b => b.code));
    q.bases = normalized.filter(code => available.has(code));

    if (!q.bases.length && this.bases.length) {
      q.bases = [this.bases[0].code];
    }
    const multi = (q.bases?.length ?? 0) > 1;

    this.basesMultiEnabled = multi;
    this.setBasesMultiEnabled(multi);

    if (!multi && (q.bases?.length ?? 0) > 1) {
      q.bases = [q.bases[0]];
    }


    this.query = q;
    this.persistBaseCodes(q.bases);

    this.aggResults = [];
    this.results = [];

    const maxGroupId = Math.max(
      ...q.groups.map((group: MARCGroup) => Number(group.id.split('-').pop()) || 0),
      0
    );
    const maxFieldId = Math.max(
      ...q.groups.flatMap((group: MARCGroup) => group.fields.map((field: MARCField) => Number(field.id.split('-').pop()) || 0)),
      0
    );
    const maxRuleId = Math.max(
      ...q.groups.flatMap((group: MARCGroup) =>
        group.fields.flatMap((field: MARCField) =>
          field.rules.map((rule: MarcRule) => Number(rule.id.split('-').pop()) || 0)
        )
      ),
      0
    );

    [q.aggregation1, q.aggregation2, q.aggregation3].forEach((aggregation: MarcAggregation) => {
      if (aggregation?.fieldCode) aggregation.userSelected = true;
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
      const isDataField = Number(groupCode) >= 10;

      if (isDataField) {
        return [{
          groupTitle: groupCode,
          groupCode: groupCode,
          groupItems: [
            {
              title: 'indikátor 1',
              code: 'ind_1',
              iconLeft: ''
            },
            {
              title: 'indikátor 2',
              code: 'ind_2',
              iconLeft: ''
            }
          ]
        }];
      }
      return [];
    }

    const isDataField = Number(groupCode) >= 10;

    const extendedGroupItems: StructuredDropdownItem[] = [...group.groupItems];

    if (isDataField) {
      extendedGroupItems.push(
        {
          title: 'indikátor 1',
          code: 'ind_1',
          iconLeft: ''
        },
        {
          title: 'indikátor 2',
          code: 'ind_2',
          iconLeft: ''
        }
      );
    }
    return [{
      ...group,
      groupItems: extendedGroupItems
    }];
  }

  private makeBaseOptions(raw: string[]): BaseOption[] {
    const uniq = new Map<string, BaseOption>();

    for (const s of (raw || [])) {
      const v = (s ?? '').toString().trim();
      if (!v) continue;

      const norm = MARCQuery.normalizeBase(v);
      if (!norm) continue;

      if (!uniq.has(norm)) {
        uniq.set(norm, { code: norm, label: v });
      }
    }

    return [...uniq.values()]
      .sort((a, b) => a.label.localeCompare(b.label, 'cs', { sensitivity: 'base' }));
  }


  private normalizeLibrary(lib: string): string {
    return (lib || '').trim().toUpperCase();
  }

  loadLibrariesWithBases(): void {
    this.marcLibrariesService.getLibrariesWithBases().pipe(
      tap(libsMap => {
        const normalizedMap: Record<string, string[]> = {};

        for (const [k, v] of Object.entries(libsMap || {})) {
          const key = this.normalizeLibrary(k);
          if (!key) continue;
          normalizedMap[key] = (v || []) as string[];
        }

        this.librariesWithBasesAll = normalizedMap;

        this.librariesWithBases = normalizedMap;

        this.libraries = Object.keys(this.librariesWithBases)
          .sort((a, b) => a.localeCompare(b, 'cs', { sensitivity: 'base' }));

        const chosenLibrary = this.pickLibrary([
          LocalStorage.getStringProperty('selectedLibrary'),
          this.query.library
        ]) || 'MZK';

        this.changeLibrary(chosenLibrary, { persistLibrary: true, persistBase: true });

        this.librariesWithBasesLoadedSubject.next(true);
      }),
      catchError(err => {
        console.error('Chyba při načítání knihoven a bází:', err);
        return of({});
      })
    ).subscribe();
  }

  private pickLibrary(preferred: string[]): string {
    for (const lib of preferred) {
      const norm = this.normalizeLibrary(lib || '');
      if (norm && this.libraries.includes(norm)) return norm;
    }
    return this.libraries[0] ?? '';
  }



  private pickBaseCode(preferred: string[]): string {
    const baseCodes = this.bases.map(b => b.code);
    const has = (code: string) => baseCodes.includes(code);

    for (const c of preferred) {
      const norm = MARCQuery.normalizeBase(c || '');
      if (norm && has(norm)) return norm;
    }

    return this.bases[0]?.code ?? '';
  }



  changeLibrary(
    library: string,
    opts: { persistLibrary?: boolean; persistBase?: boolean } = { persistLibrary: true, persistBase: true }
  ): void {
    const lib = this.normalizeLibrary(library);
    if (!lib) return;

    this.query.library = lib;
    if (opts.persistLibrary) LocalStorage.setStringProperty('selectedLibrary', lib);

    const raw = (this.librariesWithBases[lib] || []) as string[];
    this.bases = this.makeBaseOptions(raw);

    const available = this.bases.map(b => b.code);

    const preferredLists = [
      this.loadStoredBaseCodes(lib),

      MARCQuery.normalizeBases(this.query.bases || []),

      this.loadStoredBaseCodes()
    ];


    let chosen = preferredLists
      .flat()
      .map(c => MARCQuery.normalizeBase(c))
      .filter((c): c is string => !!c)
      .filter(c => available.includes(c));

    chosen = [...new Set(chosen)];

    if (!chosen.length) {
      const fallback = this.pickBaseCode([
        ...this.loadStoredBaseCodes(),
        (this.query.bases?.[0] ?? '')
      ]);
      chosen = fallback ? [fallback] : [];
    }

    this.query.bases = chosen;

    if (opts.persistBase) {
      this.persistBaseCodes(chosen);
    }
  }



  changeBases(codes: string[]): void {
    this.query.modifiedAfterSearch = true;

    const uniq: string[] = [];
    for (const c of (codes || [])) {
      const norm = MARCQuery.normalizeBase(c);
      if (!norm) continue;
      if (!uniq.includes(norm)) uniq.push(norm);
    }

    this.query.bases = uniq;

    this.persistBaseCodes(uniq);
  }



  private generateStructuredDropdownValues(): void {
    const dataGroups = this.marcTranslateService.generateStructuredGroups(this.dataCodes);
    const controlGroups = this.marcTranslateService.generateStructuredGroups(this.controlCodes);

    let controlCodesFieldsOnly = this.controlCodes.map(controlCode => ({
      field: controlCode.field,
      subfields: []
    }));


    const controlGroupsFieldsOnly = this.marcTranslateService.generateStructuredGroups(controlCodesFieldsOnly);


    this.structuredDataFields = dataGroups;
    this.structuredAggFields = [...dataGroups, ...controlGroupsFieldsOnly]
    this.structuredAllFields = [...dataGroups, ...controlGroups];

    const base = {
      groupTitle: 'marcSearch.base',
      groupCode: 'base',
      iconLeft: '',
      groupItems: [],
      translate: true
    };

    this.structuredAllFieldsWithBase = [base, ...this.structuredAllFields];
  }

  getAddColumnDropdownItems(): StructuredDropdownGroup[] {
    if (this.searchedQuery.bases.length > 1) {
      return this.structuredAllFieldsWithBase;
    }
    return this.structuredAllFields;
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

  private loadedAggPages(): number {
    return Math.ceil(this.aggResults.length / this.itemsPerPageAgg) || 1;
  }

  canGoRightInAgg(): boolean {
    const loaded = this.loadedAggPages();
    if (this.pageAgg < loaded) return true;
    return this.hasMoreAgg();
  }

  setQueryFromTemplate(template: MARCQuery) {
    const copy = this.deepCopyQuery(template);
    this.processSelectedQuery(copy);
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
      [reverseKey, currentKey],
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
            rule.expanded,
            rule.regex,
            rule.matchCase,
            rule.disabled
          )),
          field.quantifierType,
          field.quantifierValue ?? null
        )),
        group.operator,
        group.isQuantifierGroup ?? false
      )),
      query.operator,
      Array.isArray((query as any).bases) ? [...((query as any).bases || [])] : MARCQuery.normalizeBases((query as any).base),
      query.library,
      new MarcAggregation(query.aggregation1.id, query.aggregation1.fieldCode, query.aggregation1.subfieldCode, query.aggregation1.userSelected),
      new MarcAggregation(query.aggregation2.id, query.aggregation2.fieldCode, query.aggregation2.subfieldCode, query.aggregation2.userSelected),
      new MarcAggregation(query.aggregation3.id, query.aggregation3.fieldCode, query.aggregation3.subfieldCode, query.aggregation3.userSelected),
      [...(query.tableFields || [])],
      false
    );
  }



  searchFrom(): number {
    return (this.page - 1) * this.itemsPerPage;
  }

}


export type MarcVisibleView = 'search' | 'agg' | 'results';
