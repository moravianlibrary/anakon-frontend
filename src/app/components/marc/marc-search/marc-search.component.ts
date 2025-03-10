import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MARCField, MARCGroup, MARCQuery, MARCRule } from '../../../models/marc-query.model';
import { MarcSearchService } from '../../../services/marc-search.service';
import { ApiService } from '../../../services/api.service';
import { MARCTranslateService } from '../../../services/marc-translate.service';
import { Subscription } from 'rxjs';
import { LocalStorage } from '../../../utils/local-storage.service';
import { DropdownService } from '../../../services/dropdown.service';
import { determineFieldType } from '../../../utils/marc-utils';
import { MARCSearchSubfield } from '../../../models/marc-search.model';

@Component({
  selector: 'app-marc-search',
  templateUrl: './marc-search.component.html',
  styleUrls: ['./marc-search.component.scss']
})
export class MarcSearchComponent implements OnInit, OnDestroy {
  @ViewChild('dialogInput') inputElement!: ElementRef;

  private savedQuerySubscription: Subscription;

  showSaveQueryDialog = false;
  isQuerySaved = false;
  queryName: string = '';

  maxAggCount = 3;
  showAddAggByNumberBtn = false;
  showAggEmptyNumberInput = false;

  private idRuleCounter = 0;
  private idGroupCounter = 0;
  private idFieldCounter = 0;

  constructor(
    public marcSearchService: MarcSearchService,
    public marcTranslateService: MARCTranslateService,
    private api: ApiService,
    private dropdownService: DropdownService) {
  }

  ngOnInit(): void {
    this.marcSearchService.resetData();

    if (this.marcSearchService.query.groups.length === 0) {
      this.addGroupClicked();
    }

    this.marcSearchService.getSavedQueries().subscribe();
    this.marcSearchService.loadLibrariesWithBases();

    this.savedQuerySubscription = this.marcSearchService.savedQuerySelected.subscribe(
      (query) => this.processSelectedQuery(query)
    );

    this.marcSearchService.showCodes = LocalStorage.getBoolProperty('showCodes');
  }

  private generateFieldUniqueId(): string {
    this.idFieldCounter++;
    return `field-${this.idFieldCounter}`;
  }

  private generateRuleUniqueId(): string {
    this.idRuleCounter++;
    return `rule-${this.idRuleCounter}`;
  }

  private generateGroupUniqueId(): string {
    this.idGroupCounter++;
    return `group-${this.idGroupCounter}`;
  }

  changeView(viewswitch: 'name' | 'code') {
    if (viewswitch === 'name') {
      this.marcSearchService.showCodes = false;
    } else {
      this.marcSearchService.showCodes = true;
    }
  }

  toggleAggregation() {
    if (this.marcSearchService.searchAgg) {
      this.marcSearchService.query.aggregations = [];
      this.marcSearchService.searchAgg = false;
      this.showAddAggByNumberBtn = true;
      this.showAggEmptyNumberInput = false;
    } else {
      this.marcSearchService.searchAgg = true;
      this.marcSearchService.query.aggregations.push(new MARCField(this.generateFieldUniqueId(), '', false));
      this.showAddAggByNumberBtn = false;
      this.showAggEmptyNumberInput = true;
    }
  }

  addRuleClicked(groupId: string) {
    const fieldId = this.generateFieldUniqueId();
    this.marcSearchService.query.modifiedAfterSearch = true;
    const newRule: MARCRule = new MARCRule(
      this.generateRuleUniqueId(),
      'Alespoň jedno',
      new MARCField(fieldId, ''),
      'obsahuje',
      '',
      0,
      0
    );

    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);

    if (group !== undefined) {
      group.rules.push(newRule);
      if (group.rules.length > 1 && group.operator === undefined) {
        group.operator = 'AND';
      }
    }
    if (!this.marcSearchService.showCodes) {
      setTimeout(() => {
        this.dropdownService.openDropdown(fieldId);
      }, 0);
    }

  }

  addRowInRowClicked(groupId: string, ruleId: string) {

  }

  removeRowClicked(groupId: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.rules = group.rules.filter(rule => rule.id !== ruleId);
      if (group.rules.length <= 1) {
        group.operator = undefined;
      }
    }
  }

  removeAggClicked(aggId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.query.aggregations = this.marcSearchService.query.aggregations.filter(agg => agg.id !== aggId);

    if (this.marcSearchService.query.aggregations.every(agg => agg.fieldUserSelected === true) &&
      this.marcSearchService.query.aggregations.length < this.maxAggCount) {
      this.addAggregation();
      this.showAddAggByNumberBtn = true;
      this.showAggEmptyNumberInput = false;
    }

  }

  addGroupClicked() {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const newGroup: MARCGroup = {
      id: this.generateGroupUniqueId(),
      rules: [],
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

  }

  removeGroupClicked(groupId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.query.groups = this.marcSearchService.query.groups.filter(group => group.id !== groupId);
    if (this.marcSearchService.query.groups.length <= 1) {
      this.marcSearchService.query.operator = undefined;
    }
  }

  onOperatorChange(groupId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.operator = group.operator === 'AND' ? 'OR' : 'AND';
    }
  }

  onQueryOperatorChange() {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.query.operator = this.marcSearchService.query.operator === 'AND' ? 'OR' : 'AND';
  }

  onQuantifierChange(value: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);
    if (rule) {
      rule.quantifier = value;
    }
  }


  onAggChange(value: any, aggId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const aggregation = this.findAggregationById(aggId);
    console.log(aggregation);

    if (aggregation) {
      aggregation.fieldCode = value.item.code;
      aggregation.subfieldCode = value.subfield.code;
      aggregation.fullCode = 'df' + '_' + value.item.code + '.' + value.subfield.code;
      aggregation.fieldUserSelected = true;
      aggregation.subfieldUserSelected = true;
    }
    if (this.marcSearchService.query.aggregations.every(agg => agg.fieldUserSelected === true) &&
      this.marcSearchService.query.aggregations.length < this.maxAggCount) {
      this.addAggregation();
    }
  }


  onComparisonChange(value: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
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

  findAggregationById(aggregationId: string): MARCField | undefined {
    if (this.marcSearchService.query.aggregations) {
      return this.marcSearchService.query.aggregations.find(aggregation => aggregation.id === aggregationId);
    }
    return undefined;
  }


  onSearchClick() {
    this.marcSearchService.sortFieldFullCode = '';
    this.marcSearchService.sortOrder = undefined;
    this.marcSearchService.page = 1;
    this.marcSearchService.search().subscribe(() => { });
  }

  onLibraryChange(value: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.onLibraryChange(value);
  }
  onBaseChange(value: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.onBaseChange(value);
  }

  onFieldChange(value: any, ruleId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    console.log(value);
    console.log(rule);


    if (rule) {
      if (value.subfield === undefined) {
        rule.field.fieldCode = value.item.code;
        const dataType = value.item.type;
        rule.field.type = dataType;
        rule.field.fullCode = dataType + '_' + value.item.code;
        rule.field.fieldUserSelected = true;
        rule.field.subfieldUserSelected = false;
      }
      else {
        rule.field.fieldCode = value.item.code;
        rule.field.subfieldCode = value.subfield.code;
        const dataType = value.item.type;
        rule.field.type = dataType;
        rule.field.fullCode = dataType + '_' + value.item.code + '.' + value.subfield.code;
        rule.field.fieldUserSelected = true;
        rule.field.subfieldUserSelected = true;
      }



    }

  }

  onFieldInputChange(event: any, ruleId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      const value = event.target.value;
      rule.field.fullCode = rule.field.type + '_' + value + '.' + rule.field.subfieldCode;
      rule.field.fieldUserSelected = true;
      rule.field.subfieldUserSelected = true;
    }
  }

  onSubfieldChange(subfieldValue: any, ruleId: string, fieldId: string) {

    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    console.log(subfieldValue);

    if (rule) {
      rule.field.subfieldCode = subfieldValue.subfield.code;
      rule.field.fullCode = rule.field.type + '_' + rule.field.fieldCode + '.' + subfieldValue.subfield.code;
      rule.field.fieldUserSelected = true;
      rule.field.subfieldUserSelected = true;
    }

  }



  onSubfieldInputChange(event: any, ruleId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      const value = event.target.value;
      rule.field.fullCode = rule.field.type + '_' + rule.field.fieldCode + '.' + value;
      rule.field.subfieldUserSelected = true;
    }
  }

  onControlFieldChange(value: any, ruleId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.field.fieldCode = value.item.code;
      if (value.subfield && value.subfield.code) {
        const indexes = value.subfield.code.split('-');
        const indexFrom = Number(indexes[0]).toString();
        rule.indexFrom = indexFrom;

        if (indexes[2]) {
          const indexTo = Number(indexes[1]).toString();
          rule.indexTo = indexTo;
        } else {
          rule.indexTo = '0';
        }
      }
      else {
        rule.indexFrom = '0';
        rule.indexTo = '0';
      }
      const dataType = 'cf_';
      rule.field.fullCode = dataType + value.item.code + '.' + (value.subfield ? value.subfield.code : '');
      rule.field.fieldUserSelected = true;
    }
  }


  onControlFieldInputChange(ruleId: string, event: any) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);
    const value = event.target.value;

    if (rule) {
      rule.field.fullCode = rule.field.type + '_' + value + '.' + rule.indexFrom;
      rule.field.fieldUserSelected = true;
    }
  }

  onRuleInputChange(event: any, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = event;
    }
  }

  onControlFieldIndexInputChange(event: any, ruleId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      const value = event.target.value;
      rule.field.fullCode = rule.field.type + '_' + rule.field.fieldCode + '.' + value;
      rule.field.fieldUserSelected = true;
    }

  }

  onAggFieldInputChange(event: any, aggId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    let aggregation = this.findAggregationById(aggId);
    if (!aggregation) {
      return;
    }

    const value = event.target.value;
    const subfieldPart = aggregation.subfieldCode || '';
    aggregation.type = event.type;
    aggregation.fullCode = event.type + '_' + value + '.' + subfieldPart;

    if (value !== '' && value !== undefined && subfieldPart !== '') {
      aggregation.fieldUserSelected = true;
      if (this.marcSearchService.query.aggregations.every(agg => agg.fieldUserSelected === true) &&
        this.marcSearchService.query.aggregations.length < 3) {
        this.addAggregation();
        this.showAddAggByNumberBtn = true;
        this.showAggEmptyNumberInput = false;
      }
    } else {
      if ((value === '' || value === undefined) && subfieldPart === '') {
        this.removeAggClicked(aggId);
      }
      aggregation.fieldUserSelected = false;
    }

  }


  onAggSubfieldInputChange(event: any, aggId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    let aggregation = this.findAggregationById(aggId);
    if (!aggregation) {
      return;
    }

    const value = event.target.value;
    const fieldPart = aggregation.fieldCode || '';
    aggregation.type = event.type;
    aggregation.fullCode = event.type + '_' + fieldPart + '.' + value;

    if (value !== '' && value !== undefined && fieldPart !== '') {
      aggregation.fieldUserSelected = true;
      if (this.marcSearchService.query.aggregations.every(agg => agg.fieldUserSelected === true) &&
        this.marcSearchService.query.aggregations.length < 3) {
        this.addAggregation();
        this.showAddAggByNumberBtn = true;
        this.showAggEmptyNumberInput = false;
      }
    } else {
      if ((value === '' || value === undefined) && fieldPart === '') {
        this.removeAggClicked(aggId);
      }
      aggregation.fieldUserSelected = false;
    }

  }

  showEmptyAggInputClicked() {
    this.showAddAggByNumberBtn = false;
    this.showAggEmptyNumberInput = true;
  }

  addAggregation() {
    this.marcSearchService.query.aggregations.push(new MARCField(this.generateFieldUniqueId(), ''));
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

  onDeleteSearchClicked() {
    this.marcSearchService.query = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      base: '_all',
      library: 'MZK',
      aggregations: [],
      tableFields: this.marcSearchService.tableFieldFullCodes,
      modifiedAfterSearch: false
    };
    this.addGroupClicked();
    this.marcSearchService.showResults = false;
    this.marcSearchService.showAggResults = false;
    this.marcSearchService.showBackToAggResults = false;
    this.marcSearchService.searchAgg = false;
    this.marcSearchService.aggResults = [];
    this.marcSearchService.results = [];
  }


  saveQuery() {
    let queryName = this.queryName.trim();
    if (queryName === '') {
      alert('Prosím, zadejte název dotazu.');
      return;
    }
    let deepCopyQuery = this.marcSearchService.deepCopyQuery(this.marcSearchService.searchedQuery);

    deepCopyQuery.aggregations = deepCopyQuery.aggregations.filter(aggregation => aggregation.fullCode && aggregation.fullCode.trim() !== '' && aggregation.fieldUserSelected === true);
    const queryCopy = {
      name: this.queryName,
      query: {
        ...deepCopyQuery
      }
    };

    this.api.saveQuery(queryName, JSON.stringify(queryCopy)).subscribe({
      next: (response: any) => {
        if (response && response.id) {
          this.isQuerySaved = true;
          this.marcSearchService.getSavedQueries().subscribe();
          setTimeout(() => {
            this.isQuerySaved = false;
            this.showSaveQueryDialog = false;
          }, 2000);
        } else {
          console.error("Nesprávná odpověď od serveru", response);
          alert("Nastala chyba při ukládání dotazu.");
        }
      },
      error: (err) => {
        if (err.status === 400) {
          console.error("Nesprávná vstupní data:", err);
          alert("Nastala chyba: Nesprávná vstupní data.");
        } else if (err.status === 403) {
          console.error("Neplatné nebo chybějící pověření:", err);
          alert("Nemáš oprávnění k této operaci.");
        } else if (err.status === 500) {
          console.error("Interní chyba serveru:", err);
          alert("Došlo k chybě na serveru. Zkus to prosím znovu později.");
        } else {
          console.error("Neočekávaná chyba:", err);
          alert("Nastala neočekávaná chyba.");
        }
      }
    });
  }

  processSelectedQuery(query: any) {
    this.marcSearchService.query = query;
    this.marcSearchService.showResults = false;
    this.marcSearchService.showAggResults = false;
    this.marcSearchService.showBackToAggResults = false;
    this.marcSearchService.aggResults = [];
    this.marcSearchService.results = [];

    const maxGroupId = Math.max(
      ...query.groups.map((group: MARCGroup) => Number(group.id.split('-').pop()) || 0),
      0
    );

    const maxRuleId = Math.max(
      ...query.groups.flatMap((group: MARCGroup) => group.rules.map((rule: MARCRule) => Number(rule.id.split('-').pop()) || 0)),
      0
    );

    const maxFieldId = Math.max(
      ...query.groups.flatMap((group: MARCGroup) => group.rules.map((rule: MARCRule) => Number(rule.field.id.split('-').pop()) || 0)),
      ...query.aggregations.map((field: MARCField) => Number(field.id.split('-').pop()) || 0),
      0
    );

    this.marcSearchService.query.aggregations.forEach((aggregation: MARCField) => {
      aggregation.fieldUserSelected = true;
    });

    if (query.aggregations.length !== 0) {
      this.marcSearchService.searchAgg = true;
    } else {
      this.marcSearchService.searchAgg = false;
      this.marcSearchService.query.aggregations = [];
    }

    this.marcSearchService.query.groups.forEach((group: MARCGroup, groupIndex: number) => {
      group.rules.forEach((rule: MARCRule, ruleIndex: number) => {
        const savedGroup = this.marcSearchService.query.groups[groupIndex];
        const savedRule = savedGroup.rules[ruleIndex];

        if (savedRule) {
          savedRule.indexFrom = rule.indexFrom;
          savedRule.indexTo = rule.indexTo;
          savedRule.field.fieldUserSelected = true;
        }
      });
    });

    this.idGroupCounter = maxGroupId + 1;
    this.idRuleCounter = maxRuleId + 1;
    this.idFieldCounter = maxFieldId + 1;

    if (this.marcSearchService.query.aggregations.length > 0 && this.marcSearchService.query.aggregations.length < 3 && this.marcSearchService.query.aggregations.every(agg => agg.fieldUserSelected === true)) {
      this.addAggregation();
      this.showAddAggByNumberBtn = true;
      this.showAggEmptyNumberInput = false;
    }
  }

  onSavedQueryClicked(selectedQuery: any) {
    this.marcSearchService.onSavedQuerySelected(selectedQuery.id);
  }


  @HostListener('click', ['$event']) handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeQueryDialog();
    }
  }

  @HostListener('document:keydown.enter', ['$event']) onEnterKey(event: KeyboardEvent) {
    this.dropdownService.isAnyDropdownOpen()
    if (this.showSaveQueryDialog) {
      this.saveQuery()
    }
  }

  ngOnDestroy(): void {
    this.savedQuerySubscription.unsubscribe();
  }
}
