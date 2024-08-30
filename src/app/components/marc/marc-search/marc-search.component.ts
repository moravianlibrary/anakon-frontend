import { Component } from '@angular/core';
import { MARCGroup, MARCQuery, MARCRule } from '../../../models/marc-rule.model';
import { MarcSearchService } from '../../../services/marc-search.service';
import { ApiService } from '../../../services/api.service';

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

  query: MARCQuery = {
    groups: [
      {
        id: this.generateGroupUniqueId(),
        rules: [
          {
            id: this.generateRuleUniqueId(),
            quantifier: 'Alespoň jedno',
            field: { code: '100$a', name: 'Autor jméno' },
            comparison: 'obsahuje',
            input: ''
          }
        ],
        operator: undefined
      }
    ],
    operator: undefined
  };

  library = 'MZK';
  base = '03';

  constructor(
    public marcSearchService: MarcSearchService,
    private api: ApiService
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
      field: { code: '100$a', name: 'Autor jméno' },
      comparison: 'obsahuje',
      input: ''
    };

    const group = this.query.groups.find(group => group.id === groupId);
    if (group) {
      group.rules.push(newRule);
      if (group.rules.length > 1 && group.operator === undefined) {
        group.operator = 'OR';
      }
    }
  }

  removeRowClicked(groupId: string, ruleId: string) {
    const group = this.query.groups.find(group => group.id === groupId);
    if (group) {
      group.rules = group.rules.filter(rule => rule.id !== ruleId);
      if (group.rules.length <= 1) {
        group.operator = undefined;
      }
    }
  }

  addGroupClicked() {
    const newGroup: MARCGroup = {
      id: this.generateGroupUniqueId(),
      rules: [],
      operator: undefined
    };

    const newRule: MARCRule = {
      id: this.generateRuleUniqueId(),
      quantifier: 'Alespoň jedno',
      field: { code: '100$a', name: 'Autor jméno' },
      comparison: 'obsahuje',
      input: ''
    };

    newGroup.rules.push(newRule);
    this.query.groups.push(newGroup);
    if (this.query.groups.length > 1 && this.query.operator === undefined) {
      this.query.operator = 'AND';
    }
  }

  removeGroupClicked(groupId: string) {
    this.query.groups = this.query.groups.filter(group => group.id !== groupId);
    if (this.query.groups.length <= 1) {
      this.query.operator = undefined;
    }
  }

  private generateRuleUniqueId(): string {
    this.idRuleCounter++;
    return `rule-${this.idRuleCounter}`;
  }

  private generateGroupUniqueId(): string {
    this.idGroupCounter++;
    return `group-${this.idGroupCounter}`;
  }

  onOperatorChange(groupId: string) {
    const group = this.query.groups.find(group => group.id === groupId);
    if (group) {
      group.operator = group.operator === 'AND' ? 'OR' : 'AND';
    }
  }

  onQueryOperatorChange() {
    this.query.operator = this.query.operator === 'AND' ? 'OR' : 'AND';
  }

  onQuantifierChange(value: string, ruleId: string) {
    const rule = this.findRuleById(ruleId);
    if (rule) {
      rule.quantifier = value;
    }
  }

  onFieldChange(value: any, ruleId: string) {
    const rule = this.findRuleById(ruleId);
    if (rule) {
      rule.field.name = value.item.name + ' ' + value.subfield.name;
      rule.field.code = value.item.code + value.subfield.code;
    }
  }

  onComparisonChange(value: string, ruleId: string) {
    const rule = this.findRuleById(ruleId);
    if (rule) {
      rule.comparison = value;
    }
  }

  findRuleById(ruleId: string): MARCRule | undefined {
    for (const group of this.query.groups) {
      const rule = group.rules.find(r => r.id === ruleId);
      if (rule) {
        return rule;
      }
    }
    return undefined;
  }

  onSearchClick() {
    this.marcSearchService.showResults = false;
    this.marcSearchService.searchFields = [];

    this.query.groups.forEach(group => {
      group.rules.forEach(rule => {
        const [fieldCode, subfieldCode] = rule.field.code.split('$');
        const fullFieldCode = `${fieldCode}$${subfieldCode}`;
        if (!this.marcSearchService.searchFields.includes(fullFieldCode)) {
          this.marcSearchService.searchFields.push(fullFieldCode);
        }
      });
    });

    this.api.search(this.query, this.library + this.base).subscribe(response => {
      console.log(response);
      this.marcSearchService.results = response.hits.hits;
      this.marcSearchService.showResults = true;
    });
  }

  onLibraryChange(value: string) {
    this.library = value;
  }

  onBaseChange(value: string) {
    this.base = value;
  }

  onFormatFieldChange(value: string) { }

  onFormatSecondChange(value: string) { }

  onFormatThirdChange(value: string) { }
}
