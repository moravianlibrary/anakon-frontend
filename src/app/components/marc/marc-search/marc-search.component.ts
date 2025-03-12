import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MarcRule, MARCGroup, MARCQuery, MARCField } from '../../../models/marc-query.model';
import { MarcSearchService } from '../../../services/marc-search.service';
import { ApiService } from '../../../services/api.service';
import { MARCTranslateService } from '../../../services/marc-translate.service';
import { Subscription } from 'rxjs';
import { LocalStorage } from '../../../utils/local-storage.service';
import { DropdownService } from '../../../services/dropdown.service';

@Component({
  selector: 'app-marc-search',
  templateUrl: './marc-search.component.html',
  styleUrl: './marc-search.component.scss'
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
      this.marcSearchService.query.aggregations.push(new MarcRule(this.generateFieldUniqueId(), '', '', 0, 0, '', ''));
      this.showAddAggByNumberBtn = false;
      this.showAggEmptyNumberInput = true;
    }
  }

  addFieldClicked(groupId: string) {
    const fieldId = this.generateFieldUniqueId();
    this.marcSearchService.query.modifiedAfterSearch = true;
    const newField: MARCField = new MARCField(
      fieldId,
      'Alespoň jedno',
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
    if (!this.marcSearchService.showCodes) {
      setTimeout(() => {
        this.dropdownService.openDropdown(fieldId);
      }, 0);
    }

  }

  addRowInRowClicked(groupId: string, ruleId: string) {

  }

  removeFieldClicked(groupId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.fields = group.fields.filter(field => field.id !== fieldId);
      if (group.fields.length <= 1) {
        group.operator = undefined;
      }
    }
  }

  removeAggClicked(aggId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.query.aggregations = this.marcSearchService.query.aggregations.filter(agg => agg.id !== aggId);

    if (this.marcSearchService.query.aggregations.every(agg => agg.subfieldUserSelected === true) &&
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

  // onQuantifierChange(value: string, ruleId: string) {
  //   this.marcSearchService.query.modifiedAfterSearch = true;
  //   const rule = this.findRuleById(ruleId);
  //   if (rule) {
  //     rule.quantifier = value;
  //   }
  // }


  onAggChange(value: any, aggId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const aggregation = this.findAggregationById(aggId);

    if (aggregation) {
      aggregation.fullCode = 'df' + '_' + value.item.code + '.' + value.subfield.code;
      aggregation.subfieldCode = value.subfield.code;
      aggregation.subfieldUserSelected = true;
    }
    if (this.marcSearchService.query.aggregations.every(agg => agg.subfieldUserSelected === true) &&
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

  findAggregationById(aggregationId: string): MarcRule | undefined {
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

  onFieldChange(value: any, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const field = this.findFieldById(fieldId);

    if (field) {
      if (value.subfield === undefined) {
        field.fieldCode = value.item.code;
        const dataType = value.item.type;
        field.type = dataType;
        field.rules = [];
        field.rules.push(new MarcRule(
          this.generateRuleUniqueId(),
          dataType + '_' + value.item.code + '.' + '',
          '',
          0,
          0,
          '',
          '',
          true
        ));
      }
      else {
        field.fieldCode = value.item.code;
        const dataType = value.item.type;
        const subfieldCode = value.subfield.code;
        field.type = dataType;
        field.rules = [];
        field.rules.push(new MarcRule(
          this.generateRuleUniqueId(),
          dataType + '_' + value.item.code + '.' + subfieldCode,
          subfieldCode,
          0,
          0,
          'obsahuje',
          '',
          true
        ));
      }
    }
  }

  onSubfieldChange(subfieldValue: any, fieldId: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const field = this.findFieldById(fieldId);
    const rule = this.findRuleById(ruleId);

    if (rule && field) {
      rule.subfieldCode = subfieldValue.subfield.code;
      rule.fullCode = field.type + '_' + field.fieldCode + '.' + subfieldValue.subfield.code;
      field.fieldUserSelected = true;
      rule.subfieldUserSelected = true;
      if (rule.comparison === '') {
        rule.comparison = 'obsahuje';
      }
    }
  }

  // onSubfieldInputChange(event: any, ruleId: string, fieldId: string) {
  //   this.marcSearchService.query.modifiedAfterSearch = true;
  //   const rule = this.findRuleById(ruleId);

  //   if (rule) {
  //     const value = event.target.value;
  //     rule.field.fullCode = rule.field.type + '_' + rule.field.fieldCode + '.' + value;
  //     rule.field.subfieldUserSelected = true;
  //   }
  // }

  // onControlFieldChange(value: any, ruleId: string, fieldId: string) {
  //   this.marcSearchService.query.modifiedAfterSearch = true;
  //   const rule = this.findRuleById(ruleId);

  //   if (rule) {
  //     rule.field.fieldCode = value.item.code;
  //     if (value.subfield && value.subfield.code) {
  //       const indexes = value.subfield.code.split('-');
  //       const indexFrom = Number(indexes[0]).toString();
  //       rule.indexFrom = indexFrom;

  //       if (indexes[2]) {
  //         const indexTo = Number(indexes[1]).toString();
  //         rule.indexTo = indexTo;
  //       } else {
  //         rule.indexTo = '0';
  //       }
  //     }
  //     else {
  //       rule.indexFrom = '0';
  //       rule.indexTo = '0';
  //     }
  //     const dataType = 'cf_';
  //     rule.field.fullCode = dataType + value.item.code + '.' + (value.subfield ? value.subfield.code : '');
  //     rule.field.fieldUserSelected = true;
  //   }
  // }


  // onControlFieldInputChange(ruleId: string, event: any) {
  //   this.marcSearchService.query.modifiedAfterSearch = true;
  //   const rule = this.findRuleById(ruleId);
  //   const value = event.target.value;

  //   if (rule) {
  //     rule.field.fullCode = rule.field.type + '_' + value + '.' + rule.indexFrom;
  //     rule.field.fieldUserSelected = true;
  //   }
  // }

  onRuleInputChange(event: any, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = event;
    }
  }

  // onControlFieldIndexInputChange(event: any, ruleId: string, fieldId: string) {
  //   this.marcSearchService.query.modifiedAfterSearch = true;
  //   const rule = this.findRuleById(ruleId);

  //   if (rule) {
  //     const value = event.target.value;
  //     rule.field.fullCode = rule.field.type + '_' + rule.field.fieldCode + '.' + value;
  //     rule.field.fieldUserSelected = true;
  //   }

  // }

  // onAggFieldInputChange(event: any, aggId: string) {
  //   this.marcSearchService.query.modifiedAfterSearch = true;
  //   let aggregation = this.findAggregationById(aggId);
  //   if (!aggregation) {
  //     return;
  //   }

  //   const value = event.target.value;
  //   const subfieldPart = aggregation.subfieldCode || '';
  //   aggregation.type = event.type;
  //   aggregation.fullCode = event.type + '_' + value + '.' + subfieldPart;

  //   if (value !== '' && value !== undefined && subfieldPart !== '') {
  //     aggregation.fieldUserSelected = true;
  //     if (this.marcSearchService.query.aggregations.every(agg => agg.fieldUserSelected === true) &&
  //       this.marcSearchService.query.aggregations.length < 3) {
  //       this.addAggregation();
  //       this.showAddAggByNumberBtn = true;
  //       this.showAggEmptyNumberInput = false;
  //     }
  //   } else {
  //     if ((value === '' || value === undefined) && subfieldPart === '') {
  //       this.removeAggClicked(aggId);
  //     }
  //     aggregation.fieldUserSelected = false;
  //   }

  // }


  // onAggSubfieldInputChange(event: any, aggId: string) {
  //   this.marcSearchService.query.modifiedAfterSearch = true;
  //   let aggregation = this.findAggregationById(aggId);
  //   if (!aggregation) {
  //     return;
  //   }

  //   const value = event.target.value;
  //   const fieldPart = aggregation.fieldCode || '';
  //   aggregation.type = event.type;
  //   aggregation.fullCode = event.type + '_' + fieldPart + '.' + value;

  //   if (value !== '' && value !== undefined && fieldPart !== '') {
  //     aggregation.fieldUserSelected = true;
  //     if (this.marcSearchService.query.aggregations.every(agg => agg.fieldUserSelected === true) &&
  //       this.marcSearchService.query.aggregations.length < 3) {
  //       this.addAggregation();
  //       this.showAddAggByNumberBtn = true;
  //       this.showAggEmptyNumberInput = false;
  //     }
  //   } else {
  //     if ((value === '' || value === undefined) && fieldPart === '') {
  //       this.removeAggClicked(aggId);
  //     }
  //     aggregation.fieldUserSelected = false;
  //   }

  // }

  // showEmptyAggInputClicked() {
  //   this.showAddAggByNumberBtn = false;
  //   this.showAggEmptyNumberInput = true;
  // }

  addAggregation() {
    this.marcSearchService.query.aggregations.push(new MarcRule(
      this.generateFieldUniqueId(),
      '',
      '',
      0,
      0,
      '',
      '',
      false
    ));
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

    deepCopyQuery.aggregations = deepCopyQuery.aggregations.filter(aggregation => aggregation.fullCode && aggregation.fullCode.trim() !== '' && aggregation.subfieldUserSelected === true);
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

    const maxFieldId = Math.max(
      ...query.groups.flatMap((group: MARCGroup) => group.fields.map((field: MARCField) => Number(field.id.split('-').pop()) || 0)),
      0
    );

    const maxRuleId = Math.max(
      ...query.groups.flatMap((group: MARCGroup) =>
        group.fields.flatMap((field: MARCField) =>
          field.rules.map((rule: MarcRule) => Number(rule.id.split('-').pop()) || 0)
        )
      ),
      ...query.aggregations.map((field: MarcRule) => Number(field.id.split('-').pop()) || 0),
      0
    );


    this.marcSearchService.query.aggregations.forEach((aggregation: MarcRule) => {
      aggregation.subfieldUserSelected = true;
    });

    if (query.aggregations.length !== 0) {
      this.marcSearchService.searchAgg = true;
    } else {
      this.marcSearchService.searchAgg = false;
      this.marcSearchService.query.aggregations = [];
    }

    this.marcSearchService.query.groups.forEach((group: MARCGroup, groupIndex: number) => {
      group.fields.forEach((field: MARCField, fieldIndex: number) => {
        const savedGroup = this.marcSearchService.query.groups[groupIndex];
        const savedField = savedGroup.fields[fieldIndex];

        if (savedField) {
          field.rules.forEach((rule: MarcRule, ruleIndex: number) => {
            const savedRule = savedField.rules[ruleIndex];

            if (savedRule) {
              savedRule.indexFrom = rule.indexFrom;
              savedRule.indexTo = rule.indexTo;
              savedField.fieldUserSelected = true;
            }
          });
        }
      });
    });


    this.idGroupCounter = maxGroupId + 1;
    this.idRuleCounter = maxRuleId + 1;
    this.idFieldCounter = maxFieldId + 1;

    if (this.marcSearchService.query.aggregations.length > 0 && this.marcSearchService.query.aggregations.length < 3 && this.marcSearchService.query.aggregations.every(agg => agg.subfieldUserSelected === true)) {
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
