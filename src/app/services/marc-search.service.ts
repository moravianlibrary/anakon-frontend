import { Injectable } from '@angular/core';
import { MARCSearchDataField, MARCSearchSubfield } from '../models/marc-search.model';
import { MARCField, MARCQuery, MARCRule } from '../models/marc-query.model';
import { ApiService } from './api.service';
import { Observable, map } from 'rxjs';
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

  searchAgg: boolean = false;
  searchFields: MARCField[] = [];
  controlFields: string[] = [];

  aggResults: any[] = [];
  sortAggField: string = '_count';
  sortAggOrder: 'asc' | 'desc' | undefined = 'desc';
  aggKey: string | undefined = 'Klíč';

  jsonData: any;

  sortFieldFullCode: string = '';
  sortOrder: 'asc' | 'desc' | undefined;

  query: MARCQuery = {
    groups: [],
    operator: undefined,
    base: 'MZK03',
    aggregation: undefined
  };

  private currentIndex = 0;

  constructor(private api: ApiService,
    private marcTranslateService: MARCTranslateService) {
    this.generateDataFieldValues();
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
    return this.results[this.currentIndex];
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

  search() {
    this.showResults = false;
    this.showAggResults = false;
    this.showBackToAggResults = false;
    this.searchFields = [];
    this.aggResults = [];

    this.query.groups.forEach(group => {
      group.rules.forEach(rule => {
        if (!this.searchFields.includes(rule.field) && !this.tableFieldFullCodes.includes(rule.field.fullCode)) {
          this.searchFields.push(rule.field);
        }
      });
    });

    if (this.searchAgg) {
      this.api.search(this.query, this.sortAggField, this.sortAggOrder, undefined).subscribe(response => {
        this.results = response.hits.hits;
        this.resultsCount = response.hits.total.value;
        this.showResults = true;
        if (response.aggregations) {
          this.aggResults = response.aggregations.fieldCounts.buckets;
          this.aggKey = this.query.aggregation?.fullCode;
          this.showAggResults = true;
        }
      });
    }
    else {
      this.api.search(this.query, this.sortFieldFullCode, this.sortOrder, undefined).subscribe(response => {
        this.results = response.hits.hits;
        this.resultsCount = response.hits.total.value;
        this.showResults = true;
      });
    }
  }

  searchInAgg(aggKey: string) {
    this.showResults = false;
    this.showAggResults = false;
    this.aggResults = [];

    const queryCopy = JSON.parse(JSON.stringify(this.query));

    const agg = queryCopy.aggregation;
    if (agg) {
      this.searchFields.push(queryCopy.aggregation);
      const newRule: MARCRule = new MARCRule(
        'agg-condition',
        '',
        agg,
        'je rovno',
        aggKey,
        0,
        0
      );

      queryCopy.aggregation = undefined;

      this.api.search(queryCopy, this.sortFieldFullCode, this.sortOrder, newRule).subscribe(response => {
        this.results = response.hits.hits;
        this.resultsCount = response.hits.total.value;
        this.showResults = true;
        this.showBackToAggResults = true;
      });
    }

  }

}
