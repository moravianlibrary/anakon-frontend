import { Component, HostListener } from '@angular/core';
import { MARCGroup, MARCQuery, MARCRule } from '../../../models/marc-rule.model';
import { MarcSearchService } from '../../../services/marc-search.service';
import { ApiService } from '../../../services/api.service';

@Component({
  selector: 'app-marc-search',
  templateUrl: './marc-search.component.html',
  styleUrls: ['./marc-search.component.scss']
})
export class MarcSearchComponent {

  searchByFieldNumber: boolean = false;
  formatByFieldNumber: boolean = false;
  dowloadCSV: boolean = false;

  showSaveQueryDialog = false;
  queryName: string = '';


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
            field: {
              code: '100$a',
              fieldName: 'Autor',
              subfieldName: 'jméno'
            },
            comparison: 'obsahuje',
            input: ''
          }
        ],
        operator: undefined
      }
    ],
    operator: undefined
  };

  base = 'MZK03';

  constructor(
    public marcSearchService: MarcSearchService,
    private api: ApiService) {
  }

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
      field: {
        code: '100$a',
        fieldName: 'Autor',
        subfieldName: 'jméno'
      },
      comparison: 'obsahuje',
      input: ''
    };

    const group = this.query.groups.find(group => group.id === groupId);
    if (group) {
      group.rules.push(newRule);
      if (group.rules.length > 1 && group.operator === undefined) {
        group.operator = 'AND';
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
      field: {
        code: '100$a',
        fieldName: 'Autor',
        subfieldName: 'jméno'
      },
      comparison: 'obsahuje',
      input: ''
    };

    newGroup.rules.push(newRule);
    this.query.groups.push(newGroup);

    const groupWithOperator = this.query.groups.find(group => group.operator !== undefined);
    if (groupWithOperator && this.query.operator === undefined) {
      this.query.operator = groupWithOperator.operator === 'AND' ? 'OR' : 'AND';
    }

    if (this.query.operator === undefined && this.query.groups.length > 1) {
      this.query.operator = 'OR';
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
      rule.field.fieldName = value.item.name;
      rule.field.subfieldName = value.subfield.name;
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

    this.api.search(this.query, this.base).subscribe(response => {
      this.marcSearchService.results = response.hits.hits;
      this.marcSearchService.showResults = true;
    });
  }

  onBaseChange(value: string) {
    this.base = value;
  }

  onFieldInputChange(ruleId: string, event: any, part: 'field' | 'subfield') {
    const rule = this.findRuleById(ruleId);
    if (rule) {
      const value = event.target.value;

      if (part === 'field') {
        const subfieldPart = rule.field.code.split('$')[1] || '';
        rule.field.code = `${value}$${subfieldPart}`;
      } else if (part === 'subfield') {
        const fieldPart = rule.field.code.split('$')[0] || '';
        rule.field.code = `${fieldPart}$${value}`;
      }
    }
  }

  openSaveQueryDialog() {
    this.showSaveQueryDialog = true;
  }

  closeQueryDialog() {
    this.queryName = '';
    this.showSaveQueryDialog = false;
  }

  saveQuery() {
    if (this.queryName.trim() === '') {
      alert('Prosím, zadejte název dotazu.');
      return;
    }

    const queries = JSON.parse(localStorage.getItem('queries') || '[]');

    queries.push({
      name: this.queryName,
      query: this.query
    });

    localStorage.setItem('queries', JSON.stringify(queries));

    this.closeQueryDialog();
  }

  getSavedQueries(): any[] {
    return JSON.parse(localStorage.getItem('queries') || '[]');
  }

  onSavedQueryClicked(selectedQuery: any) {
    const savedQueries = this.getSavedQueries();
    const query = savedQueries.find(q => q.name === selectedQuery.name);

    if (query) {
      this.query = query.query;

      const maxGroupId = Math.max(
        ...query.query.groups.map((group: any) => group.id || 0),
        0
      );

      const maxRuleId = Math.max(
        ...query.query.groups.flatMap((group: any) => group.rules.map((rule: any) => rule.id || 0)),
        0
      );

      this.idGroupCounter = maxGroupId + 1;
      this.idRuleCounter = maxRuleId + 1;
    } else {
      alert('Dotaz nebyl nalezen.');
    }
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeQueryDialog();
    }
  }
}
