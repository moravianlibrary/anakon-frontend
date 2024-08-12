import { Component } from '@angular/core';
import { MARCRule } from '../marc-rule.model';

@Component({
  selector: 'app-marc-search',
  templateUrl: './marc-search.component.html',
  styleUrl: './marc-search.component.scss'
})
export class MarcSearchComponent {
  rules: MARCRule[] = [
    {
      operator: 'AND',
      what: 'Alespoň jedno pole',
      where: 'všechna pole',
      does: 'obsahuje',
      input: ''
    }
  ];
}
