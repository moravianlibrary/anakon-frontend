import { Component } from '@angular/core';
import { MARCGroup, MARCRule } from '../../../models/marc-rule.model';
import { MarcSearchService } from '../../../services/marc-search.service';

@Component({
  selector: 'app-marc-search',
  templateUrl: './marc-search.component.html',
  styleUrl: './marc-search.component.scss'
})
export class MarcSearchComponent {

  searchByFieldNumber: boolean = false;
  formatByFieldNumber: boolean = false;
  dowloadCSV: boolean = false;

  private idRuleCounter = 0;
  private idGroupCounter = 0;

  groups: MARCGroup[] = [
    {
      id: this.generateGroupUniqueId(),
      rules: [
        {
          id: this.generateRuleUniqueId(),
          quantifier: 'Alespoň jedno',
          field: 'všechna pole',
          comparison: 'obsahuje',
          input: ''
        }
      ],
      operator: 'AND'
    }
  ];

  constructor(
    public marcSearchService: MarcSearchService
  ) { }

  toggleSearchByFieldNumber() {
    this.searchByFieldNumber = !this.searchByFieldNumber;
  }

  toggleFormatByFieldNumber() {
    this.formatByFieldNumber = !this.formatByFieldNumber;
  }

  toggleDowloadCSV() {
    this.dowloadCSV = !this.dowloadCSV;
  }

  addRowClicked(groupId: string) {
    const newRule: MARCRule = {
      id: this.generateRuleUniqueId(),
      quantifier: 'Alespoň jedno',
      field: 'všechna pole',
      comparison: 'obsahuje',
      input: ''
    };

    const group = this.groups.find(group => group.id === groupId);
    if (group) {
      group.rules.push(newRule);
    }
  }

  removeRowClicked(groupId: string, ruleId: string) {
    const group = this.groups.find(group => group.id === groupId);
    if (group) {
      group.rules = group.rules.filter(rule => rule.id !== ruleId);
    }
  }

  addGroupClicked() {
    const newGroup: MARCGroup = {
      id: this.generateGroupUniqueId(),
      rules: [],
      operator: 'AND'
    };

    const newRule: MARCRule = {
      id: this.generateRuleUniqueId(),
      quantifier: 'Alespoň jedno',
      field: 'všechna pole',
      comparison: 'obsahuje',
      input: ''
    };

    newGroup.rules.push(newRule);
    this.groups.push(newGroup);
  }

  removeGroupClicked(groupId: string) {
    this.groups = this.groups.filter(group => group.id !== groupId);
  }

  private generateRuleUniqueId(): string {
    this.idRuleCounter++;
    return `rule-${this.idRuleCounter}`;
  }

  private generateGroupUniqueId(): string {
    this.idGroupCounter++;
    return `group-${this.idGroupCounter}`;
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
