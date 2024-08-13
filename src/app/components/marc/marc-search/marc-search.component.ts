import { Component } from '@angular/core';
import { MARCRule } from '../marc-rule.model';

@Component({
  selector: 'app-marc-search',
  templateUrl: './marc-search.component.html',
  styleUrl: './marc-search.component.scss'
})
export class MarcSearchComponent {

  searchByFieldNumber: boolean = false;
  formatByFieldNumber: boolean = false;
  dowloadCSV: boolean = false;

  private idCounter = 0;

  rules: MARCRule[] = [
    {
      id: this.generateUniqueId(),
      operator: 'AND',
      what: 'Alespoň jedno pole',
      where: 'všechna pole',
      does: 'obsahuje',
      input: ''
    }
  ];

  toggleSearchByFieldNumber() {
    this.searchByFieldNumber = !this.searchByFieldNumber;
  }

  toggleFormatByFieldNumber() {
    this.formatByFieldNumber = !this.formatByFieldNumber;
  }

  toggleDowloadCSV() {
    this.dowloadCSV = !this.dowloadCSV;
  }

  addRowClicked() {
    const newRule: MARCRule = {
      id: this.generateUniqueId(),
      operator: 'AND',
      what: 'Alespoň jedno pole',
      where: 'všechna pole',
      does: 'začíná na',
      input: ''
    };
    this.rules.push(newRule);
  }

  private generateUniqueId(): string {
    this.idCounter++;
    return `rule-${this.idCounter}`;
  }

  removeRowClicked(ruleId: string) {
    this.rules = this.rules.filter(rule => rule.id !== ruleId);
  }

  onOperatorChange(value: string) { }

  onWhatChange(value: string) { }

  onWhereChange(value: string) { }

  onDoesChange(value: string) { }

  onLibraryChange(value: string) { }

  onBaseChange(value: string) { }

  onFormatFieldChange(value: string) { }

  onFormatSecondChange(value: string) { }

  onFormatThirdChange(value: string) { }
}
