import { Injectable } from '@angular/core';
import { MARCSearchDataField, MARCSearchSubfield } from '../models/marc-search.model';
import { MARCField, MARCQuery, MARCRule } from '../models/marc-query.model';
import { ApiService } from './api.service';
import { BehaviorSubject, Observable, map, of, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { MARCTranslateService } from './marc-translate.service';

@Injectable({
  providedIn: 'root'
})
export class MarcSearchService {

  showResults = false;
  showAggResults = false;
  showBackToAggResults = false;
  results: any[] = [];
  resultsCount: number = 0;
  aggResultsCount: number = 0;
  isLoading = false;

  searchAgg: boolean = false;
  searchFields: MARCField[] = [];
  controlFields: string[] = [];

  aggResults: any[] = [];
  sortAggField: string = '_count';
  sortAggOrder: 'asc' | 'desc' | undefined = 'desc';
  aggKey: string | undefined = 'Klíč';
  currentAggResultIndex: number = 0;

  itemsPerPage = 500;
  page = 1;

  jsonData: any;

  sortFieldFullCode: string = '';
  sortOrder: 'asc' | 'desc' | undefined;

  private savedQueriesSubject = new BehaviorSubject<MARCQuery[]>([]);
  public savedQueries$: Observable<MARCQuery[]> = this.savedQueriesSubject.asObservable();
  private queriesLoaded = false;

  query: MARCQuery = {
    id: 'new-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    base: 'MZK03',
    aggregation: undefined,
    saved: false
  };

  searchedQuery: MARCQuery = {
    id: 'new-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    base: 'MZK03',
    aggregation: undefined,
    saved: false
  };
  searchedAggKey: string | undefined = 'Klíč';
  searchedNewRule: MARCRule;
  searchedAgg = false;

  private currentIndex = 0;

  constructor(private api: ApiService,
    private marcTranslateService: MARCTranslateService) {
    this.generateDataFieldValues();
  }

  get savedQueries(): MARCQuery[] {
    return this.savedQueriesSubject.value;
  }
  setResults(results: any[]) {
    this.results = results;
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

    if (this.searchedAgg && this.showBackToAggResults) {
      /// opravit
      return this.searchInAggAfterPageChanged(this.searchedAggKey || '', 0).pipe(
        tap(() => {
        }));
    }
    if (this.searchedAgg && !this.showBackToAggResults) {
      /// opravit
      return this.search(false).pipe(
        tap(() => {
        }));
    }
    return this.search(false).pipe(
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
  ];


  dataFieldValues: MARCSearchDataField[] = [];

  private generateDataFieldValues(): void {
    this.dataFieldValues = this.marcTranslateService.generateFieldValues(this.fieldCodes);
  }


  tableFieldFullCodes: string[] = [
    'df_856.u',
    'df_245.a',
    'cf_001'
  ];

  comparisonValuesPositive: string[] = [
    'je rovno',
    'obsahuje',
    'začíná na',
    'končí na',
    'existuje',
    'regEx'];
  comparisonValuesNegative: string[] = [
    'není rovno',
    'neobsahuje',
    'nezačíná na',
    'nekončí na',
    'neexistuje',
    'negRegEx'
  ];

  bases: string[] = [
    'MZK01',
    'MZK03',
    'MZK04'
  ];

  backToAggClicked() {
    this.showResults = false;
    this.showBackToAggResults = false;
    this.showAggResults = true;
    this.resultsCount = this.aggResultsCount;
  }


  getSavedQueries() {
    this.api.getSavedQueries().subscribe((response: any) => {
      const queries = MARCQuery.fromJsonArray(response);
      this.savedQueriesSubject.next(queries);
    });
  }


  clearSavedQueries() {
    this.queriesLoaded = false;
    this.savedQueriesSubject.next([]);
  }


  search(searchVisibleQuery = true): Observable<any> {
    this.showResults = false;
    this.showAggResults = false;
    this.showBackToAggResults = false;
    this.searchFields = [];
    this.aggResults = [];
    this.isLoading = true;

    if (searchVisibleQuery) {
      this.searchedQuery = this.deepCopyQuery(this.query);
      this.searchedAggKey = this.query.aggregation?.fullCode;
      this.searchedAgg = this.searchAgg;
    }

    let requestQuery = searchVisibleQuery ? this.query : this.searchedQuery;

    requestQuery.groups.forEach(group => {
      group.rules.forEach(rule => {
        if (rule.field.type !== 'cf' && !this.searchFields.some(field => field.fullCode.includes(rule.field.fullCode)) && !this.tableFieldFullCodes.includes(rule.field.fullCode)) {
          this.searchFields.push(rule.field);
        }
      });
    });

    if (this.searchedAgg) {
      return this.api.search(requestQuery, this.sortAggField, this.sortAggOrder, undefined, this.itemsPerPage, this.searchFrom()).pipe(
        tap(response => {
          this.isLoading = false;
          this.results = response.hits.hits;
          this.resultsCount = response.hits.total.value;
          this.showResults = true;
          if (response.aggregations) {
            this.aggResults = response.aggregations.fieldCounts.buckets;
            this.aggKey = this.query.aggregation?.fullCode;
            this.showAggResults = true;
            this.aggResultsCount = this.resultsCount;
          }
          return;
        })
      );
    } else {
      return this.api.search(requestQuery, this.sortFieldFullCode, this.sortOrder, undefined, this.itemsPerPage, this.searchFrom()).pipe(
        tap(response => {
          this.isLoading = false
          this.results = response.hits.hits;
          this.resultsCount = response.hits.total.value;
          this.showResults = true;
          return;
        })
      );
    }
  }


  searchInAggAfterPageChanged(aggKey: string, index: number): Observable<any> {
    this.showResults = false;
    this.showAggResults = false;
    this.isLoading = true;


    const requestQuery = this.deepCopyQuery(this.searchedQuery);
    requestQuery.aggregation = undefined;

    return this.api.search(requestQuery, this.sortFieldFullCode, this.sortOrder, this.searchedNewRule, this.itemsPerPage, this.searchFrom()).pipe(
      tap(response => {
        this.isLoading = false
        this.currentAggResultIndex = index;
        this.results = response.hits.hits;
        this.resultsCount = response.hits.total.value;
        this.showResults = true;
        this.showAggResults = false;
        this.showBackToAggResults = true;
        return;
      })
    );
  }



  searchInAgg(aggKey: string, index: number): Observable<any> {
    this.showResults = false;
    this.showAggResults = false;
    this.isLoading = true;

    const requestQuery = this.deepCopyQuery(this.searchedQuery);

    const agg = requestQuery.aggregation;

    if (agg) {
      if (agg.type !== 'cf' && !this.searchFields.some(field => field.fullCode.includes(agg.fullCode)) && !this.tableFieldFullCodes.includes(agg.fullCode)) {
        this.searchFields.push(agg);
      }
      const newRule: MARCRule = new MARCRule(
        'agg-condition',
        '',
        agg,
        'je rovno',
        aggKey,
        0,
        0
      );

      this.searchedNewRule = newRule;

      requestQuery.aggregation = undefined;

      return this.api.search(requestQuery, this.sortFieldFullCode, this.sortOrder, newRule, this.itemsPerPage, this.searchFrom()).pipe(
        tap(response => {
          this.isLoading = false;
          this.currentAggResultIndex = index;
          this.results = response.hits.hits;
          this.resultsCount = response.hits.total.value;
          this.showResults = true;
          this.showAggResults = false;
          this.showBackToAggResults = true;
          return;
        })
      );
    } else {
      this.isLoading = false;
      return of();
    }
  }


  deepCopyQuery(query: MARCQuery): MARCQuery {
    return {
      ...query,
      groups: query.groups.map(group => ({
        ...group,
        rules: group.rules.map(rule => ({
          id: rule.id,
          quantifier: rule.quantifier,
          field: new MARCField(rule.field.fullCode),
          comparison: rule.comparison,
          input: rule.input,
          _indexFrom: rule._indexFrom,
          _indexTo: rule._indexTo,
          indexFrom: rule.indexFrom,
          indexTo: rule.indexTo
        }))
      })),
      aggregation: query.aggregation ? new MARCField(query.aggregation.fullCode) : undefined
    };
  }


  searchFrom(): number {
    return (this.page - 1) * this.itemsPerPage;
  }

}
