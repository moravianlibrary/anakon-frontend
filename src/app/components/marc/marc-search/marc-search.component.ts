import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MARCField, MARCGroup, MARCQuery, MARCRule } from '../../../models/marc-query.model';
import { MarcSearchService } from '../../../services/marc-search.service';
import { ApiService } from '../../../services/api.service';
import { MARCTranslateService } from '../../../services/marc-translate.service';
import { Subscription } from 'rxjs';
import { LocalStorage } from '../../../utils/local-storage.service';
import { DropdownService } from '../../../services/dropdown.service';

@Component({
  selector: 'app-marc-search',
  templateUrl: './marc-search.component.html',
  styleUrls: ['./marc-search.component.scss']
})
export class MarcSearchComponent implements OnInit, OnDestroy {
  @ViewChild('dialogInput') inputElement!: ElementRef;

  private savedQuerySubscription: Subscription;

  searchByFieldNumber: boolean = false;

  showSaveQueryDialog = false;
  isQuerySaved = false;
  queryName: string = '';

  maxAggCount = 3;
  showAddAggByNumberBtn = false;
  showAggEmptyNumberInput = false;

  addFieldType: 'df' | 'cf' = 'df';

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

    this.searchByFieldNumber = LocalStorage.getBoolProperty('searchByFieldNumber');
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

  toggleSearchByFieldNumber() {
    this.searchByFieldNumber = !this.searchByFieldNumber;
    LocalStorage.setBoolProperty('searchByFieldNumber', this.searchByFieldNumber);


    if (this.searchByFieldNumber && this.marcSearchService.query.aggregations.length === this.maxAggCount && this.marcSearchService.query.aggregations.every((agg) => agg.userSelected === true)) {
      this.showAddAggByNumberBtn = false;
      this.showAggEmptyNumberInput = false;
    }
    else if (this.searchByFieldNumber && this.marcSearchService.query.aggregations.length < this.maxAggCount) {
      this.showAddAggByNumberBtn = true;
      this.showAggEmptyNumberInput = false;
    }
    else {
      this.showAddAggByNumberBtn = false;
      this.showAggEmptyNumberInput = true;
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
      this.marcSearchService.query.aggregations.push(new MARCField(this.generateFieldUniqueId(), ''));
      this.showAddAggByNumberBtn = false;
      this.showAggEmptyNumberInput = true;
    }
  }

  onAddFieldTypeChanged(fieldType: string, groupId: string) {
    if (fieldType === 'datové pole') {
      this.addFieldType = 'df';
      this.addRowClicked(groupId);
    } else {
      this.addFieldType = 'cf';
      this.addControlRowClicked(groupId);
    }
  }

  addRowClicked(groupId: string) {
    const fieldId = this.generateFieldUniqueId();
    this.marcSearchService.query.modifiedAfterSearch = true;
    const newRule: MARCRule = new MARCRule(
      this.generateRuleUniqueId(),
      'Alespoň jedno',
      new MARCField(fieldId, 'df_100.a', true),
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
    if (!this.searchByFieldNumber) {
      setTimeout(() => {
        this.dropdownService.openDropdown(fieldId);
      }, 0);
    }

  }

  addControlRowClicked(groupId: string) {
    const fieldId = this.generateFieldUniqueId();

    this.marcSearchService.query.modifiedAfterSearch = true;
    const newRule: MARCRule = new MARCRule(
      this.generateRuleUniqueId(),
      '',
      new MARCField(fieldId, 'cf_001', true),
      'je rovno',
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
    if (!this.searchByFieldNumber) {
      setTimeout(() => {
        this.dropdownService.openDropdown(fieldId);
      }, 0);
    }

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

    if (this.marcSearchService.query.aggregations.every(agg => agg.userSelected === true) &&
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

    const newRule: MARCRule = new MARCRule(
      this.generateRuleUniqueId(),
      'Alespoň jedno',
      new MARCField(this.generateFieldUniqueId(), 'df_100.a', true),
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
    if (aggregation) {
      aggregation.fieldCode = value.item.code;
      aggregation.subfieldCode = value.subfield.code;
      aggregation.fullCode = 'df' + '_' + value.item.code + '.' + value.subfield.code;
      aggregation.userSelected = true;
    }
    if (this.marcSearchService.query.aggregations.every(agg => agg.userSelected === true) &&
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

    if (rule) {
      rule.field.fieldCode = value.item.code;
      rule.field.subfieldCode = value.subfield.code;
      const dataType = 'df_';
      rule.field.fullCode = dataType + value.item.code + '.' + value.subfield.code;
      rule.field.userSelected = true;
    }
  }

  onFieldInputChange(event: any, ruleId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      const value = event.target.value;
      rule.field.fullCode = rule.field.type + '_' + value + '.' + rule.field.subfieldCode;
      rule.field.userSelected = true;
    }
  }

  onSubfieldInputChange(event: any, ruleId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      const value = event.target.value;
      rule.field.fullCode = rule.field.type + '_' + rule.field.fieldCode + '.' + value;
      rule.field.userSelected = true;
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
      rule.field.userSelected = true;
    }
  }

  onControlFieldInputChange(ruleId: string, event: any) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);
    const value = event.target.value;

    if (rule) {
      rule.field.fullCode = rule.field.type + '_' + value + '.' + rule.indexFrom;
      rule.field.userSelected = true;
    }
  }


  onControlFieldIndexInputChange(event: any, ruleId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      const value = event.target.value;
      rule.field.fullCode = rule.field.type + '_' + rule.field.fieldCode + '.' + value;
      rule.field.userSelected = true;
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
    const aggType = aggregation.type !== '' ? aggregation.type : 'df';
    aggregation.type = aggType;
    aggregation.fullCode = aggType + '_' + value + '.' + subfieldPart;

    if (value !== '' && value !== undefined && subfieldPart !== '') {
      aggregation.userSelected = true;
      if (this.marcSearchService.query.aggregations.every(agg => agg.userSelected === true) &&
        this.marcSearchService.query.aggregations.length < 3) {
        this.addAggregation();
        this.showAddAggByNumberBtn = true;
        this.showAggEmptyNumberInput = false;
      }
    } else {
      if ((value === '' || value === undefined) && subfieldPart === '') {
        this.removeAggClicked(aggId);
      }
      aggregation.userSelected = false;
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
    const aggType = aggregation.type !== '' ? aggregation.type : 'df';
    aggregation.type = aggType;
    aggregation.fullCode = aggType + '_' + fieldPart + '.' + value;

    if (value !== '' && value !== undefined && fieldPart !== '') {
      aggregation.userSelected = true;
      if (this.marcSearchService.query.aggregations.every(agg => agg.userSelected === true) &&
        this.marcSearchService.query.aggregations.length < 3) {
        this.addAggregation();
        this.showAddAggByNumberBtn = true;
        this.showAggEmptyNumberInput = false;
      }
    } else {
      if ((value === '' || value === undefined) && fieldPart === '') {
        this.removeAggClicked(aggId);
      }
      aggregation.userSelected = false;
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

    deepCopyQuery.aggregations = deepCopyQuery.aggregations.filter(aggregation => aggregation.fullCode && aggregation.fullCode.trim() !== '' && aggregation.userSelected === true);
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
      aggregation.userSelected = true;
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
          savedRule.field.userSelected = true;
        }
      });
    });

    this.idGroupCounter = maxGroupId + 1;
    this.idRuleCounter = maxRuleId + 1;
    this.idFieldCounter = maxFieldId + 1;

    if (this.marcSearchService.query.aggregations.length > 0 && this.marcSearchService.query.aggregations.length < 3 && this.marcSearchService.query.aggregations.every(agg => agg.userSelected === true)) {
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
