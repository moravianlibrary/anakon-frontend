import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MarcRule, MARCGroup, MARCQuery, MARCField, MarcAggregation } from '../../../models/marc-query.model';
import { MarcSearchService } from '../../../services/marc-search.service';
import { ApiService } from '../../../services/api.service';
import { MARCTranslateService } from '../../../services/marc-translate.service';
import { Subscription } from 'rxjs';
import { LocalStorage } from '../../../utils/local-storage.service';
import { DropdownService } from '../../../services/dropdown.service';
import { determineFieldType } from '../../../utils/marc-utils';

@Component({
  selector: 'app-marc-search',
  templateUrl: './marc-search.component.html',
  styleUrl: './marc-search.component.scss'
})
export class MarcSearchComponent implements OnInit {

  maxAggCount = 3;

  displaySavedQuery = (query: MARCQuery) => query.label;

  displayLibrary = (libraryCode: string) => libraryCode.toUpperCase();
  displayBase = (libraryBase: string) => libraryBase.toUpperCase();

  showHelpDialog: boolean = false;

  resetKeys: any = {
    aggregation1: 0,
    aggregation2: 0,
    aggregation3: 0
  };

  constructor(
    public marcSearchService: MarcSearchService,
    public marcTranslateService: MARCTranslateService,
    private api: ApiService,
    private dropdownService: DropdownService) {
  }

  ngOnInit(): void {
  }

  onAddGroup(openDropdown = true) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const newGroup: MARCGroup = {
      id: this.marcSearchService.generateGroupUniqueId(),
      fields: [],
      operator: undefined
    };

    this.marcSearchService.query.groups.push(newGroup);

    const groupWithOperator = this.marcSearchService.query.groups.find(group => group.operator !== undefined);
    if (groupWithOperator && this.marcSearchService.query.operator === undefined) {
      this.marcSearchService.query.operator = groupWithOperator.operator === 'AND' ? 'OR' : 'AND';
    }

    if (this.marcSearchService.query.operator === undefined && this.marcSearchService.query.groups.length > 1) {
      this.marcSearchService.query.operator = 'OR';
    }

    this.onAddField(newGroup.id, openDropdown);
  }

  onRemoveGroup(groupId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.query.groups = this.marcSearchService.query.groups.filter(group => group.id !== groupId);
    if (this.marcSearchService.query.groups.length <= 1) {
      this.marcSearchService.query.operator = undefined;
    }
  }

  onAddField(groupId: string, openDropdown = true) {
    const fieldId = this.marcSearchService.generateFieldUniqueId();
    this.marcSearchService.query.modifiedAfterSearch = true;

    const newField: MARCField = new MARCField(
      fieldId,
      '',
      false,
      []
    );

    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
    if (group !== undefined) {
      group.fields.push(newField);
      if (group.fields.length > 1 && group.operator === undefined) {
        group.operator = 'AND';
      }
    }

    if (!this.marcSearchService.showCodes && openDropdown) {
      setTimeout(() => {
        this.dropdownService.openDropdown(fieldId);
      }, 0);
    }
  }


  onChangeField(value: any, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const field = this.findFieldById(fieldId);

    if (field) {
      field.fieldUserSelected = true;
      field.fieldCode = value.groupCode;
      field.rules = [];
      console.log(value);


      const newRule = new MarcRule(
        this.marcSearchService.generateRuleUniqueId(),
        value.itemCode || '',
        'equals',
        '',
        !!value.itemCode
      );

      field.rules.push(newRule);
    }
  }

  onClearField(fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const field = this.findFieldById(fieldId);

    if (field) {
      field.fieldUserSelected = false;
      field.fieldCode = '';
      field.rules = [];
    }
  }

  determineFieldType(fieldCode: string) {
    return determineFieldType(fieldCode);
  }


  onChangeSubfield(value: any, fieldId: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const field = this.findFieldById(fieldId);
    const rule = this.findRuleById(ruleId);

    if (rule && field) {
      rule.subfieldCode = value.itemCode !== '' ? value.itemCode : value.groupCode;
      rule.subfieldUserSelected = true;
      rule.input = '';
      rule.expanded = false;
      if (!rule.comparison) {
        rule.comparison = 'equals';
      }
    }
  }

  onClearSubfield(fieldId: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const field = this.findFieldById(fieldId);
    const rule = this.findRuleById(ruleId);

    if (rule && field) {
      rule.subfieldCode = '';
      rule.subfieldUserSelected = true;
      rule.input = '';
      rule.expanded = false;
      if (!rule.comparison) {
        rule.comparison = 'equals';
      }
    }
  }


  onRemoveField(groupId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
    const field = this.findFieldById(fieldId);
    if (group && field) {
      group.fields = group.fields.filter(field => field.id !== fieldId);
      if (group.fields.length <= 1) {
        group.operator = undefined;
      }
    }
  }

  onAddRuleToField(groupId: string, fieldId: string) {
    const field = this.findFieldById(fieldId);
    if (field) {
      const newRule = new MarcRule(
        this.marcSearchService.generateRuleUniqueId(),
        '',
        'equals',
        '',
        false
      );
      field.rules.push(newRule);
    }
  }


  onChangeRuleInput(event: any, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = event;
    }
  }

  changeRuleExpanded(expanded: boolean, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.expanded = expanded;
    }
  }

  onEnterAutocompleterTerm(inputTerm: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = inputTerm;
    }
  }

  onToggleExpandRule(groupId: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.expanded = !rule.expanded;
      const group = this.marcSearchService.query.groups.find(group => group.id === groupId);

      if (group !== undefined) {
        if (rule.expanded) {
          if (group.operator === undefined) {
            group.operator = 'AND';
          }
        }
        else {
          if (group.fields.length <= 1) {
            group.operator = undefined;
          }
        }
      }
    }
  }

  onRemoveRule(groupId: string, fieldId: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
    const field = this.findFieldById(fieldId);
    if (group && field) {
      if (field.rules.length > 1) {
        field.rules = field.rules.filter(rule => rule.id !== ruleId);
      }
      else {
        group.fields = group.fields.filter(field => field.id !== fieldId);
        if (group.fields.length <= 1) {
          group.operator = undefined;
        }
      }
    }
  }

  onChangeComparison(ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);
    const value = rule?.comparison === 'equals' ? 'not-equals' : 'equals';
    if (rule) {
      rule.comparison = value;
    }
  }


  onChangeOperator(groupId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.operator = group.operator === 'AND' ? 'OR' : 'AND';
    }
  }

  onChangeQueryOperator() {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.query.operator = this.marcSearchService.query.operator === 'AND' ? 'OR' : 'AND';
  }


  onChangeAgg(value: any, aggregation: MarcAggregation) {
    this.marcSearchService.query.modifiedAfterSearch = true;

    let groupCode = value.group?.groupCode || value.groupCode || '';
    let itemCode = value.groupItem?.groupItemCode || value.itemCode || '';

    aggregation.fieldCode = groupCode || '';
    aggregation.subfieldCode = itemCode || '';

    aggregation.userSelected = true;
  }


  onClearAgg(agg: MarcAggregation) {
    const query = this.marcSearchService.query;

    const aggs = [
      query.aggregation1,
      query.aggregation2,
      query.aggregation3
    ];

    const index = aggs.findIndex(a => a.id === agg.id);

    if (index === -1) return;
    for (let i = index; i < aggs.length; i++) {
      aggs[i].fieldCode = '';
      aggs[i].subfieldCode = '';
      aggs[i].userSelected = false;

      this.resetKeys[`aggregation${i + 1}`]++;
    }

    this.marcSearchService.query.modifiedAfterSearch = true;
  }



  isAggregationDisabled(index: number): boolean {
    const q = this.marcSearchService.query;
    if (index === 0) return false;
    if (index === 1) return !q.aggregation1?.userSelected;
    if (index === 2) return !q.aggregation2?.userSelected;
    return true;
  }

  findRuleById(ruleId: string): MarcRule | undefined {
    for (const group of this.marcSearchService.query.groups) {
      for (const field of group.fields) {
        const rule = field.rules.find(r => r.id === ruleId);
        if (rule) {
          return rule;
        }
      }
    }
    return undefined;
  }

  findFieldById(fieldId: string): MARCField | undefined {
    for (const group of this.marcSearchService.query.groups) {
      const field = group.fields.find(f => f.id === fieldId);
      if (field) {
        return field;
      }
    }
    return undefined;
  }

  onChangeLibrary(value: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.changeLibrary(value);
  }


  onChangeBase(value: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.changeBase(value);
  }

  // onChooseSavedQuery(selectedQuery: any) {
  //   this.marcSearchService.selectSavedQuery(selectedQuery.id);
  // }

  onSearch() {
    this.marcSearchService.sortFieldFullCode = '';
    this.marcSearchService.sortOrder = undefined;
    this.marcSearchService.page = 1;

    this.marcSearchService.search().subscribe(() => { });
  }

  onChooseSavedQuery(query: MARCQuery) {
    this.marcSearchService.selectSavedQuery(query.id);
  }

  onCancelSearch() {
    this.marcSearchService.query = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      base: 'VŠE',
      library: 'MZK',
      aggregation1: new MarcAggregation('agg-1', '', '', false),
      aggregation2: new MarcAggregation('agg-2', '', '', false),
      aggregation3: new MarcAggregation('agg-3', '', '', false),
      tableFields: this.marcSearchService.tableFieldFullCodes,
      modifiedAfterSearch: false
    };

    this.marcSearchService.searchedQuery = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      base: 'VŠE',
      library: 'MZK',
      aggregation1: new MarcAggregation('agg-1', '', '', false),
      aggregation2: new MarcAggregation('agg-2', '', '', false),
      aggregation3: new MarcAggregation('agg-3', '', '', false),
      tableFields: this.marcSearchService.tableFieldFullCodes,
      modifiedAfterSearch: false
    };
    this.marcSearchService.itemsPerPage = 50;
    this.marcSearchService.visibleView = 'search';
    this.marcSearchService.previousView = 'search';
    this.marcSearchService.aggResults = [];
    this.marcSearchService.results = [];
  }

  onOpenHelpDialog() {
    this.showHelpDialog = true;

  }

  closeAnyDialog() {
    this.showHelpDialog = false;
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }
  }
}
