import { Injectable } from '@angular/core';
import { Field } from '../models/field.model';
import { MARCData } from '../models/marc-data.model';
import { MARCQuery } from '../models/marc-rule.model';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class MarcSearchService {

  showResults = false;
  results: any[] = [];
  resultsCount: number = 0;

  searchFields: string[] = [];
  controlFields: string[] = [];

  jsonData: any;

  sortField: string | undefined;
  sortOrder: 'asc' | 'desc' | undefined;

  query: MARCQuery = {
    groups: [],
    operator: undefined,
    base: 'MZK03'
  };

  private currentIndex = 0;

  constructor(private api: ApiService) { }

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

  fieldValues: Field[] = [
    {
      name: 'Autor',
      code: '100',
      subfields: [
        { name: 'jméno', code: '$a' },
        { name: 'datum', code: '$d' },
        { name: 'role', code: '$4' },
        { name: 'číslo autority', code: '$7' }
      ]
    },
    {
      name: 'Vedlejší autor',
      code: '700',
      subfields: [
        { name: 'jméno', code: '$a' },
        { name: 'datum', code: '$d' },
        { name: 'role', code: '$4' },
        { name: 'číslo autority', code: '$7' }
      ]
    },
    {
      name: 'Titul',
      code: '245',
      subfields: [
        { name: 'název', code: '$a' },
        { name: 'vedlejší název', code: '$b' },
        { name: 'číslo části', code: '$n' },
        { name: 'název části', code: '$p' }
      ]
    },
    {
      name: 'Lokační údaje',
      code: '910',
      subfields: [
        { name: 'sigla', code: '$a' },
        { name: 'signatura', code: '$b' }
      ]
    },
    {
      name: 'Elektronická lokace',
      code: '856',
      subfields: [
        { name: 'URL', code: '$u' },
        { name: 'popisek odkazu', code: '$y' },
        { name: 'poznámka', code: '$z' }
      ]
    },
    {
      name: 'Nakladatelské údaje',
      code: '260',
      subfields: [
        { name: 'místo vydání', code: '$a' },
        { name: 'nakladatel', code: '$b' },
        { name: 'datum vydání', code: '$c' }
      ]
    }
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

  getFieldAndSubfieldName(code: string): { fieldName: string, subfieldName: string } | null {
    const [fieldCode, subfieldCode] = code.split('$');
    const field = this.fieldValues.find(f => f.code === fieldCode);

    if (field) {
      const subfield = field.subfields.find(s => s.code === ('$' + subfieldCode));
      if (subfield) {
        return { fieldName: field.name, subfieldName: subfield.name };
      }
    }
    return null;
  }

  formatFieldToElastic(marcField: string, dataType: 'cf' | 'df') {
    if (marcField.includes('$')) {
      return 'df_' + marcField.split('$')[0] + '.' + marcField.split('$')[1];
    }
    return marcField;
  }

  search() {
    this.showResults = false;
    this.searchFields = [];

    this.query.groups.forEach(group => {
      group.rules.forEach(rule => {
        console.log(rule.field.code);

        if (!this.searchFields.includes(rule.field.code) && rule.field.code !== '856$u' && rule.field.code !== '245$a') {
          this.searchFields.push(rule.field.code);
        }
      });
    });

    this.api.search(this.query, this.sortField, this.sortOrder).subscribe(response => {
      this.results = response.hits.hits;
      this.resultsCount = response.hits.total.value;
      this.showResults = true;
    });
  }
}
