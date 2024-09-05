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

  constructor() { }
}
