import { EventEmitter, Injectable } from '@angular/core';
import { MARCSearchField, MARCSearchSubfield, FilteredResult } from '../models/marc-search.model';
import { MarcRule, MARCQuery, MARCField, MARCGroup } from '../models/marc-query.model';
import { ApiService } from './api.service';
import { BehaviorSubject, Observable, catchError, map, of, tap, throwError } from 'rxjs';
import { MARCTranslateService } from './marc-translate.service';
import { AggregationTableData } from '../models/marc-aggregation-result.model';
import { LocalStorage } from '../utils/local-storage.service';
import { determineFieldType, extractFieldCode } from '../utils/marc-utils';

@Injectable({
  providedIn: 'root'
})
export class MarcSearchService {

  showResults = false;
  showAggResults = false;
  showBackToAggResults = false;
  private showResultsSubject = new BehaviorSubject<boolean>(false);
  showResults$ = this.showResultsSubject.asObservable();
  visibleView: 'search' | 'results' = 'search';

  showCodes: boolean = false;

  results: any[] = [];
  resultsCount: number = 0;
  aggResultsCount: number = 0;
  isLoading = false;
  filteredResults: FilteredResult[] = [];

  searchAgg: boolean = false;
  controlFields: string[] = [];

  aggResults: AggregationTableData[] = [];
  sortAggField: string = 'count';
  sortAggOrder: 'asc' | 'desc' | undefined = 'desc';
  aggKeys: string[] = [];
  currentAggResultIndex: number = 0;
  currentAggResultRow: AggregationTableData;
  aggRowCount: number = 0;
  searchInAggValues: string[] = [];

  itemsPerPage = 50;
  page = 1;

  jsonData: any;

  sortFieldFullCode: string = '';
  sortOrder: 'asc' | 'desc' | undefined;

  splitByFullCode: string = '';
  showFullUrl: boolean = false;

  private idRuleCounter = 0;
  private idGroupCounter = 0;
  private idFieldCounter = 0;

  private savedQueriesSubject = new BehaviorSubject<MARCQuery[]>([]);
  public savedQueries$: Observable<MARCQuery[]> = this.savedQueriesSubject.asObservable();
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
    base: 'VŠE',
    library: 'mzk',
    aggregations: [],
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
    base: 'VŠE',
    library: 'mzk',
    aggregations: [],
    tableFields: [],
    modifiedAfterSearch: false
  };

  searchedAggKeys: string[] = [];
  searchedNewRule: MARCField;
  searchedAgg = false;

  private currentIndex = 0;

  dataFieldValues: MARCSearchField[] = [];
  controlFieldValues: MARCSearchField[] = [];
  allFieldValues: MARCSearchField[] = [];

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

  private fieldCodes = [
    { field: '100', subfields: ['a', 'd', '4', '7'] },
    { field: '700', subfields: ['a', 'd', '4', '7'] },
    { field: '245', subfields: ['a', 'b', 'n', 'p'] },
    { field: '910', subfields: ['a', 'b'] },
    { field: '856', subfields: ['u', 'y', 'z'] },
    { field: '260', subfields: ['a', 'b', 'c'] },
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
    this.generateFieldValues();
    this.query.tableFields = this.tableFieldFullCodes;
    this.searchedQuery.tableFields = this.tableFieldFullCodes;
    this.getSavedQueries();
  }

  resetData(): void {
    this.query = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      base: 'VŠE',
      library: 'MZK',
      aggregations: [],
      tableFields: this.tableFieldFullCodes,
      modifiedAfterSearch: false
    };
    this.setResults([]);
    this.aggResults = [];
    this.showResults = false;
    this.showAggResults = false;
    this.showBackToAggResults = false;
    this.searchAgg = false;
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
      base: 'VŠE',
      library: 'mzk',
      aggregations: [],
      tableFields: [],
      modifiedAfterSearch: false
    };

    this.itemsPerPage = 50;
    this.query = query;
    this.showResults = false;
    this.showAggResults = false;
    this.showBackToAggResults = false;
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
      ...query.aggregations.map((field: MarcRule) => Number(field.id.split('-').pop()) || 0),
      0
    );


    this.query.aggregations.forEach((aggregation: MarcRule) => {
      aggregation.subfieldUserSelected = true;
    });

    if (query.aggregations.length !== 0) {
      this.searchAgg = true;
    } else {
      this.searchAgg = false;
      this.query.aggregations = [];
    }

    this.idGroupCounter = maxGroupId + 1;
    this.idRuleCounter = maxRuleId + 1;
    this.idFieldCounter = maxFieldId + 1;

    if (this.query.aggregations.length > 0 && this.query.aggregations.length < 3 && this.query.aggregations.every(agg => agg.subfieldUserSelected === true)) {
      this.addAggregation();
    }
  }

  addAggregation() {
    this.query.aggregations.push(new MarcRule(
      this.generateFieldUniqueId(),
      '',
      '',
      '',
      '',
      false
    ));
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

  getSubfieldsOptionsForField(fieldType: 'cf' | 'df' | undefined, fieldCode: string): MARCSearchSubfield[] {
    if (fieldType === undefined) {
      return [];
    }
    const field = this.allFieldValues.find(f => f.code === fieldCode && f.type === fieldType);

    if (!field) {
      return [];
    }

    const subfields: MARCSearchSubfield[] = field.subfields.map(subfield =>
      new MARCSearchSubfield(subfield.code, subfield.name)
    );

    if (fieldType === 'df') {
      subfields.push(new MARCSearchSubfield('ind_1', 'indikátor 1'));
      subfields.push(new MARCSearchSubfield('ind_2', 'indikátor 2'));
    }


    return subfields;
  }


  loadLibrariesWithBases(): void {
    this.api.getLibrariesWithBasesViaAggregation().pipe(
      tap(librariesWithBases => {
        this.librariesWithBases = librariesWithBases;
        this.libraries = Object.keys(librariesWithBases);

        this.libraries.forEach(library => {
          if (this.librariesWithBases[library].length > 2) {
            this.librariesWithBases[library].unshift('VŠE');
          }
        });

        const savedLibrary = LocalStorage.getStringProperty('selectedLibrary');
        const savedBase = LocalStorage.getStringProperty('selectedBase');

        this.query.library = savedLibrary && this.libraries.includes(savedLibrary) ? savedLibrary : this.libraries[0];
        this.bases = this.librariesWithBases[this.query.library] || [];

        if (this.bases.length > 1) {
          this.query.base = savedBase && this.bases.includes(savedBase) ? savedBase : this.bases[0];
        } else if (this.bases.length === 1) {
          this.query.base = this.bases[0];
        } else {
          this.query.base = 'VŠE';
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
      this.query.base = 'VŠE';
    }
  }


  changeBase(base: string): void {
    this.query.base = base;
    LocalStorage.setStringProperty('selectedBase', base);
  }

  private generateFieldValues(): void {
    this.allFieldValues = this.marcTranslateService.generateFieldValues(this.fieldCodes);
    this.dataFieldValues = this.allFieldValues.filter((fieldValue) => fieldValue.type !== 'cf');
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

  onPageChanged(page: number): Observable<any> {
    this.page = page;

    if (!this.searchedAgg) {
      /// opravit
      return this.search(false).pipe(
        tap(() => {
        }));
    }
    return this.searchInAgg(this.currentAggResultRow, this.currentAggResultIndex).pipe(
      tap(() => {
      }));
  }

  navigate(direction: 'previous' | 'next') {
    if (direction === 'previous' && this.currentIndex > 0) {
      this.currentIndex--;
    } else if (direction === 'next' && this.currentIndex < this.results.length - 1) {
      this.currentIndex++;
    }
  }

  backToAgg() {
    this.showResults = false;
    this.showBackToAggResults = false;
    this.showAggResults = true;
    this.resultsCount = this.aggResultsCount;
  }


  getSavedQueries(): Observable<MARCQuery[]> {
    return this.api.getSavedQueries().pipe(
      tap((response: any) => {

        const queries = MARCQuery.fromJsonArray(response);
        this.savedQueriesSubject.next(queries);
        this.queriesLoadedSubject.next(true);
      })
    );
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

  search(searchVisibleQuery = true): Observable<any> {
    this.showResults = false;
    this.showAggResults = false;
    this.showBackToAggResults = false;
    this.aggResults = [];
    this.isLoading = true;


    if (searchVisibleQuery) {
      this.query.modifiedAfterSearch = false;
    }

    let requestQuery = searchVisibleQuery ? this.deepCopyQuery(this.query) : this.deepCopyQuery(this.searchedQuery);

    requestQuery.aggregations = requestQuery.aggregations.filter(aggregation => aggregation.fullCode && aggregation.fullCode.trim() !== '' && aggregation.subfieldUserSelected === true);
    if (requestQuery.aggregations.length === 0) {
      this.searchedAgg = false;
    }

    requestQuery.groups.forEach(group => {
      group.fields.forEach(field => {
        field.rules.forEach(rule => {
          if (!(field.type === 'df' && (rule.subfieldCode === undefined || rule.subfieldCode === '')) &&
            !requestQuery.tableFields.includes(rule.fullCode) && field.fieldUserSelected) {
            requestQuery.tableFields.push(rule.fullCode);
          }
        })

      });
    });
    this.searchedQuery.tableFields.forEach((tableField) => {
      if (!requestQuery.tableFields.includes(tableField)) {
        requestQuery.tableFields.push(tableField);
      }
    })

    requestQuery.tableFields = this.sortTableFields(requestQuery.tableFields);

    if (searchVisibleQuery) {
      this.searchedQuery = this.deepCopyQuery(requestQuery);
      this.searchedAggKeys = requestQuery.aggregations.map(agg => agg.fullCode);
      this.searchedAgg = this.searchAgg;
    }

    if (requestQuery.aggregations.length === 0) {
      this.searchedAgg = false;
    }

    if (this.searchedAgg) {

      let searchedAggKeys = this.searchedAggKeys;

      return this.api.search(requestQuery, '_count', this.sortAggOrder, true, this.itemsPerPage, this.searchFrom()).pipe(
        tap(response => {
          this.isLoading = false;

          if (response.aggregations) {
            const processedRows = this.processAggregation(response.aggregations, searchedAggKeys);
            this.aggResults = processedRows;
            this.sortAggField = 'count';
            this.sortAggOrder = 'desc';
            this.sortAggTable();
            this.showAggResults = true;
            this.showResultsSubject.next(true);
          }
          else {
            this.setResults(response.hits.hits);
            this.resultsCount = response.hits.total.value;
            this.showResults = true;
          }
        }),
        catchError(error => this.handleError(error))
      );
    } else {
      return this.api.search(requestQuery, this.sortFieldFullCode, this.sortOrder, false, this.itemsPerPage, this.searchFrom()).pipe(
        tap(response => {
          this.isLoading = false;
          this.setResults(response.hits.hits);
          this.resultsCount = response.hits.total.value;
          this.showResults = true;
        }),
        catchError(error => this.handleError(error))
      );
    }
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

  searchInAgg(row: AggregationTableData, index: number): Observable<any> {
    this.showResults = false;
    this.showAggResults = false;
    this.searchInAggValues = [];
    this.isLoading = true;
    this.searchedQuery.modifiedAfterSearch = false;

    const requestQuery = this.deepCopyQuery(this.searchedQuery);

    requestQuery.aggregations = requestQuery.aggregations.filter(aggregation => aggregation.fullCode && aggregation.fullCode.trim() !== '' && aggregation.subfieldUserSelected === true);

    requestQuery.groups.forEach(group => {
      group.fields.forEach(field => {
        field.rules.forEach(rule => {
          if (!requestQuery.tableFields.includes(rule.fullCode) && field.fieldUserSelected) {
            requestQuery.tableFields.push(rule.fullCode);
          }
        })
      });
    });

    let aggFields: MARCField[] = [];

    for (let agg of requestQuery.aggregations) {
      const aggType = determineFieldType(agg.fullCode);
      const fieldCode = extractFieldCode(agg.fullCode);

      if (aggType !== 'cf' && !requestQuery.tableFields.includes(agg.fullCode)) {
        requestQuery.tableFields.push(agg.fullCode);
      }


      if (aggType !== 'cf') {
        this.searchInAggValues.push(row.keyValuePairs[agg.fullCode]);

        let existingAggField = aggFields.find(field => field.fieldCode === fieldCode);
        let existingAggFieldIndex = aggFields.findIndex(field => field.fieldCode === fieldCode);

        const newRule = {
          id: `agg-rule-${agg.id}`,
          fullCode: agg.fullCode,
          subfieldCode: agg.subfieldCode,
          subfieldUserSelected: agg.subfieldUserSelected,
          _indexFrom: 0,
          _indexTo: 0,
          indexFrom: "0",
          indexTo: "0",
          comparison: row.keyValuePairs[agg.fullCode] !== 'N/A' ? 'je rovno' : 'neexistuje',
          input: row.keyValuePairs[agg.fullCode],
          expanded: false
        };

        if (existingAggFieldIndex === aggFields.length - 1 && existingAggField) {
          existingAggField.rules.push(newRule);
        } else {
          aggFields.push({
            id: `agg-field-${agg.id}`,
            quantifier: 'Alespoň jedno',
            type: aggType,
            fieldCode: fieldCode,
            fieldUserSelected: true,
            rules: [newRule]
          });
        }
      }
    }


    return this.api.search(requestQuery, '_count', this.sortOrder, false, this.itemsPerPage, this.searchFrom(), aggFields).pipe(
      tap(response => {
        this.currentAggResultIndex = index;
        this.currentAggResultRow = row;
        this.setResults(response.hits.hits);
        this.resultsCount = response.hits.total.value;
        this.showResults = true;
        this.showAggResults = false;
        this.showBackToAggResults = true;
        this.isLoading = false;
      }),
      catchError(error => this.handleError(error))
    );
  }



  deepCopyQuery(query: MARCQuery): MARCQuery {
    return {
      ...query,
      groups: query.groups.map(group => ({
        ...group,
        fields: group.fields.map(field => ({
          id: field.id,
          quantifier: field.quantifier,
          type: field.type,
          fieldCode: field.fieldCode,
          fieldUserSelected: field.fieldUserSelected,
          rules: field.rules.map(rule => ({
            id: rule.id,
            fullCode: rule.fullCode,
            subfieldCode: rule.subfieldCode,
            subfieldUserSelected: rule.subfieldUserSelected,
            comparison: rule.comparison,
            input: rule.input,
            expanded: rule.expanded
          }))
        }))
      })),
      aggregations: query.aggregations ? query.aggregations.map(agg => {

        let newAgg = MarcRule.fromJson(agg);
        newAgg.subfieldUserSelected = agg.subfieldUserSelected;
        return newAgg;
      }
      ) : [],
      tableFields: query.tableFields ? [...query.tableFields] : [],
      modifiedAfterSearch: false,
      id: query.id,
      created: query.created,
      lastModified: query.lastModified,
      label: query.label
    };
  }


  searchFrom(): number {
    return (this.page - 1) * this.itemsPerPage;
  }

}
