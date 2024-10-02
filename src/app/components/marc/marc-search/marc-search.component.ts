import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { MARCField, MARCGroup, MARCQuery, MARCRule } from '../../../models/marc-query.model';
import { MarcSearchService } from '../../../services/marc-search.service';
import { ApiService } from '../../../services/api.service';
import { MARCTranslateService } from '../../../services/marc-translate.service';
import { MARCSearchDataField } from '../../../models/marc-search.model';

@Component({
  selector: 'app-marc-search',
  templateUrl: './marc-search.component.html',
  styleUrls: ['./marc-search.component.scss']
})
export class MarcSearchComponent implements OnInit {
  @ViewChild('dialogInput') inputElement!: ElementRef;

  searchByFieldNumber: boolean = false;
  formatByFieldNumber: boolean = false;
  dowloadCSV: boolean = false;

  showSaveQueryDialog = false;
  isQuerySaved = false;
  queryName: string = '';

  private idRuleCounter = 0;
  private idGroupCounter = 0;

  constructor(
    public marcSearchService: MarcSearchService,
    public marcTranslateService: MARCTranslateService) {
  }

  ngOnInit(): void {
    this.addGroupClicked();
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

  toggleAggregation() {
    if (this.marcSearchService.searchAgg) {
      this.marcSearchService.query.aggregation = undefined;
      this.marcSearchService.searchAgg = false;
    } else {
      this.marcSearchService.query.aggregation = {
        fullCode: 'df_100.a',
        fieldCode: '100',
        subfieldCode: 'a',
        type: 'df'
      };
      this.marcSearchService.searchAgg = true;
    }
  }

  addRowClicked(groupId: string) {
    const newRule: MARCRule = new MARCRule(
      this.generateRuleUniqueId(),
      'Alespoň jedno',
      new MARCField('df_100.a'),
      'obsahuje',
      '',
      0,
      0
    );

    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.rules.push(newRule);
      if (group.rules.length > 1 && group.operator === undefined) {
        group.operator = 'AND';
      }
    }
  }

  removeRowClicked(groupId: string, ruleId: string) {
    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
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

    const newRule: MARCRule = new MARCRule(
      this.generateRuleUniqueId(),
      'Alespoň jedno',
      new MARCField('df_100.a'),
      'obsahuje',
      '',
      0,
      0
    );

    newGroup.rules.push(newRule);
    this.marcSearchService.query.groups.push(newGroup);

    const groupWithOperator = this.marcSearchService.query.groups.find(group => group.operator !== undefined);
    if (groupWithOperator && this.marcSearchService.query.operator === undefined) {
      this.marcSearchService.query.operator = groupWithOperator.operator === 'AND' ? 'OR' : 'AND';
    }

    if (this.marcSearchService.query.operator === undefined && this.marcSearchService.query.groups.length > 1) {
      this.marcSearchService.query.operator = 'OR';
    }

    console.log(this.marcSearchService.query);

  }

  removeGroupClicked(groupId: string) {
    this.marcSearchService.query.groups = this.marcSearchService.query.groups.filter(group => group.id !== groupId);
    if (this.marcSearchService.query.groups.length <= 1) {
      this.marcSearchService.query.operator = undefined;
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
    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.operator = group.operator === 'AND' ? 'OR' : 'AND';
    }
  }

  onQueryOperatorChange() {
    this.marcSearchService.query.operator = this.marcSearchService.query.operator === 'AND' ? 'OR' : 'AND';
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
      rule.field.fieldCode = value.item.code;
      rule.field.subfieldCode = value.subfield.code;
      const dataType = value.item instanceof MARCSearchDataField ? 'df_' : 'cf_';
      rule.field.fullCode = dataType + value.item.code + '.' + value.subfield.code;

    }
  }

  onAggChange(value: any) {
    const aggregation = this.marcSearchService.query.aggregation;
    if (aggregation) {
      aggregation.fieldCode = value.item.code;
      aggregation.subfieldCode = value.subfield.code;
      const dataType = value.item instanceof MARCSearchDataField ? 'df_' : 'cf_';
      aggregation.fullCode = dataType + value.item.code + '.' + value.subfield.code;
    }
  }


  onComparisonChange(value: string, ruleId: string) {
    const rule = this.findRuleById(ruleId);
    if (rule) {
      rule.comparison = value;
    }
  }

  findRuleById(ruleId: string): MARCRule | undefined {
    for (const group of this.marcSearchService.query.groups) {
      const rule = group.rules.find(r => r.id === ruleId);
      if (rule) {
        return rule;
      }
    }
    return undefined;
  }

  onSearchClick() {
    this.marcSearchService.sortFieldFullCode = '';
    this.marcSearchService.sortOrder = undefined;
    this.marcSearchService.search();
  }

  onBaseChange(value: string) {
    this.marcSearchService.query.base = value;
  }

  onFieldInputChange(ruleId: string, event: any) {
    const rule = this.findRuleById(ruleId);

    if (rule) {
      const value = event.target.value;
      rule.field.fullCode = rule.field.type + '_' + value + '.' + rule.field.subfieldCode;
    }
  }

  onSubfieldInputChange(ruleId: string, event: any) {
    const rule = this.findRuleById(ruleId);

    if (rule) {
      const value = event.target.value;
      rule.field.fullCode = rule.field.type + '_' + rule.field.fieldCode + '.' + value;
    }
  }

  onAggFieldInputChange(event: any) {
    if (!this.marcSearchService.query.aggregation) {
      return;
    }

    const value = event.target.value;
    const subfieldPart = this.marcSearchService.query.aggregation.subfieldCode || '';
    this.marcSearchService.query.aggregation.fullCode = this.marcSearchService.query.aggregation.type + '_' + value + '.' + subfieldPart;


  }

  onAggSubfieldInputChange(event: any) {
    if (!this.marcSearchService.query.aggregation) {
      return;
    }

    const value = event.target.value;
    const fieldPart = this.marcSearchService.query.aggregation.fieldCode || '';
    this.marcSearchService.query.aggregation.fullCode = this.marcSearchService.query.aggregation.type + '_' + fieldPart + '.' + value;

  }


  openSaveQueryDialog() {
    this.showSaveQueryDialog = true;

    setTimeout(() => {
      this.inputElement.nativeElement.focus();
    }, 0);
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

    const queryCopy = {
      name: this.queryName,
      query: {
        ...this.marcSearchService.query,
        groups: this.marcSearchService.query.groups.map(group => ({
          ...group,
          rules: group.rules.map(rule => ({
            ...rule,
            indexFrom: rule.indexFrom, // getter
            indexTo: rule.indexTo // getter
          }))
        }))
      }
    };

    queries.push(queryCopy);

    localStorage.setItem('queries', JSON.stringify(queries));
    this.isQuerySaved = true;
    setTimeout(() => {
      this.isQuerySaved = false;
      this.showSaveQueryDialog = false;
    }, 2000);
  }

  getSavedQueries(): any[] {
    return JSON.parse(localStorage.getItem('queries') || '[]');
  }

  onSavedQueryClicked(selectedQuery: any) {
    const savedQueries = this.getSavedQueries();
    const query = savedQueries.find(q => q.name === selectedQuery.name);

    if (query) {
      this.marcSearchService.query = query.query;

      console.log(query);

      const maxGroupId = Math.max(
        ...query.query.groups.map((group: MARCGroup) => group.id.split('-')[1] || 0),
        0
      );

      const maxRuleId = Math.max(
        ...query.query.groups.flatMap((group: MARCGroup) => group.rules.map((rule: any) => rule.id.split('-')[1] || 0)),
        0
      );

      if (query.query.aggregation) {
        this.marcSearchService.searchAgg = true;
      } else {
        this.marcSearchService.searchAgg = false;
        this.marcSearchService.query.aggregation = undefined;
      }

      query.query.groups.forEach((group: MARCGroup, groupIndex: number) => {
        group.rules.forEach((rule: MARCRule, ruleIndex: number) => {
          const savedGroup = this.marcSearchService.query.groups[groupIndex];
          const savedRule = savedGroup.rules[ruleIndex];

          if (savedRule) {
            savedRule.indexFrom = rule.indexFrom;
            savedRule.indexTo = rule.indexTo;
          }
        });
      });

      console.log('indexFrom::', this.marcSearchService.query.groups[0].rules[1].indexFrom);

      this.idGroupCounter = maxGroupId + 1;
      this.idRuleCounter = maxRuleId + 1;
    } else {
      alert('Dotaz nebyl nalezen.');
    }
  }


  addControlRowClicked(groupId: string) {
    const newRule: MARCRule = new MARCRule(
      this.generateRuleUniqueId(),
      '',
      new MARCField('cf_001'),
      'je rovno',
      '',
      1,
      0
    );

    console.log(this.marcSearchService.query);

    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.rules.push(newRule);
      if (group.rules.length > 1 && group.operator === undefined) {
        group.operator = 'AND';
      }
    }
  }

  onControlFieldInputChange(ruleId: string, event: any) {

    const rule = this.findRuleById(ruleId);
    const value = event.target.value;

    if (rule) {
      rule.field.fullCode = rule.field.type + '_' + value;
    }
  }

  @HostListener('click', ['$event']) handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeQueryDialog();
    }
  }

  @HostListener('document:keydown.enter', ['$event']) onEnterKey(event: KeyboardEvent) {
    if (this.showSaveQueryDialog) {
      this.saveQuery()
    }
    else {
      this.onSearchClick();

    }
  }

}
