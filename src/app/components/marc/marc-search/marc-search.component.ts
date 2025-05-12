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
export class MarcSearchComponent implements OnInit {

  maxAggCount = 3;

  autocompleterResults: string[] = [];

  constructor(
    public marcSearchService: MarcSearchService,
    public marcTranslateService: MARCTranslateService,
    private api: ApiService,
    private dropdownService: DropdownService) {
  }

  ngOnInit(): void {
  }



  toggleAggregation() {
    if (this.marcSearchService.searchAgg) {
      this.marcSearchService.query.aggregations = [];
      this.marcSearchService.searchAgg = false;
    } else {
      this.marcSearchService.searchAgg = true;
      this.marcSearchService.query.aggregations.push(new MarcRule(this.marcSearchService.generateFieldUniqueId(), '', '', '', ''));
    }
  }

  addFieldClicked(groupId: string, openDropdown = true) {
    const fieldId = this.marcSearchService.generateFieldUniqueId();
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
    if (!this.marcSearchService.showCodes && openDropdown) {
      setTimeout(() => {
        this.dropdownService.openDropdown(fieldId);
      }, 0);
    }

  }

  addRowToFieldClicked(groupId: string, fieldId: string) {
    const field = this.findFieldById(fieldId);
    if (field) {
      field.rules.push(new MarcRule(
        this.marcSearchService.generateRuleUniqueId(),
        field.type + '_' + field.fieldCode + '.' + '',
        '',
        '',
        '',
        false
      ))
    }
  }

  removeRuleClicked(groupId: string, fieldId: string, ruleId: string) {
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

  removeFieldClicked(groupId: string, fieldId: string) {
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

  removeAggClicked(aggId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.query.aggregations = this.marcSearchService.query.aggregations.filter(agg => agg.id !== aggId);

    if (this.marcSearchService.query.aggregations.every(agg => agg.subfieldUserSelected === true) &&
      this.marcSearchService.query.aggregations.length < this.maxAggCount) {
      this.marcSearchService.addAggregation();
    }

  }

  addGroupClicked(openDropdown = true) {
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

    this.addFieldClicked(newGroup.id, openDropdown);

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
      this.marcSearchService.addAggregation();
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
    this.marcSearchService.visibleView = 'results';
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
      field.fieldUserSelected = true;
      if (value.subfield === undefined) {
        field.fieldCode = value.item.code;
        const dataType = value.item.type;
        field.type = dataType;
        field.rules = [];
        field.rules.push(new MarcRule(
          this.marcSearchService.generateRuleUniqueId(),
          dataType + '_' + value.item.code,
          '',
          '',
          '',
          false
        ));
      }
      else {
        field.fieldCode = value.item.code;
        const dataType = value.item.type;
        const subfieldCode = value.subfield.code;
        field.type = dataType;
        field.rules = [];
        field.rules.push(new MarcRule(
          this.marcSearchService.generateRuleUniqueId(),
          dataType + '_' + value.item.code + '.' + subfieldCode,
          subfieldCode,
          'je rovno',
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
        rule.comparison = 'je rovno';
      }
      rule.input = '';
    }
  }

  onRuleInputChange(event: any, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = event;
    }
  }

  onAutocompleterTermEntered(inputTerm: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = inputTerm;
    }
  }

  getAutocompleteResults(searchTerm: string, fullCode: string, ruleInput: string): void {
    this.autocompleterResults = [];
    this.api.getAutocompleteResults(searchTerm, this.marcSearchService.query.library, this.marcSearchService.query.base, fullCode).subscribe((results) => {
      if (searchTerm === ruleInput) {
        this.autocompleterResults = results;
      }
    });
  }

  expandRuleClicked(groupId: string, ruleId: string) {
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
    this.marcSearchService.searchedQuery = {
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
    this.addGroupClicked(false);
    this.marcSearchService.itemsPerPage = 50;
    this.marcSearchService.showResults = false;
    this.marcSearchService.showAggResults = false;
    this.marcSearchService.showBackToAggResults = false;
    this.marcSearchService.searchAgg = false;
    this.marcSearchService.aggResults = [];
    this.marcSearchService.results = [];
  }

  onSavedQueryClicked(selectedQuery: any) {
    this.marcSearchService.onSavedQuerySelected(selectedQuery.id);
  }

}
