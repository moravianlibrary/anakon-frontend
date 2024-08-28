import { Injectable } from '@angular/core';
import { Field } from '../models/field.model';

@Injectable({
  providedIn: 'root'
})
export class MarcSearchService {

  showResults = false;
  results: any[] = [];

  searchFields: string[] = [];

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
        { name: 'provenience dat', code: '$7' },
        { name: 'relationship', code: '$4' }
      ]
    },
    {
      name: 'Titul',
      code: '245',
      subfields: [
        { name: 'název', code: '$a' }
      ]
    },
    {
      name: 'Signatura',
      code: '910',
      subfields: [
        { name: 'signatura', code: '$b' }
      ]
    },
    {
      name: 'Elektronický přístup a lokace',
      code: '856',
      subfields: [
        { name: 'odkaz', code: '$u' }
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

  libraries: string[] = [
    'MZK'
  ];

  bases: string[] = [
    '01',
    '03'
  ];

  constructor() { }
}
