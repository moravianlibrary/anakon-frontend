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
      name: 'autor',
      code: '100',
      subfields: [
        { name: 'jméno', code: '$a' },
        { name: 'datum', code: '$d' },
        { name: 'provenience dat', code: '$7' },
        { name: 'relationship', code: '$4' }
      ]
    },
    {
      name: 'titul',
      code: '245',
      subfields: [
        { name: 'titul', code: '$a' }
      ]
    },
    {
      name: 'signatura',
      code: '910',
      subfields: [
        { name: 'signatura', code: '$b' }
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
