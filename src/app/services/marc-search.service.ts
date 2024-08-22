import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class MarcSearchService {

  quantifierValues: string[] = [
    'Alespoň jedno',
    'Všechna',
    'Více než',
    'Méně než',
    'Právě'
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

  constructor() { }
}
