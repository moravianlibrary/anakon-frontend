import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { MarcRule, MARCGroup, MARCQuery, MARCField, MarcAggregation, BaseOption, MarcQuantifierType, IndicatorOption } from '../../../models/marc-query.model';
import { MarcSearchService } from '../../../services/marc-search.service';
import { MARCTranslateService } from '../../../services/marc-translate.service';
import { DropdownService } from '../../../services/dropdown.service';
import { determineFieldType } from '../../../utils/marc-utils';
import { SavedQueriesFacade, PersistedQuery } from '../../../services/saved-queries-facade.service';
import { AuthService } from '../../../services/auth.service';
import { TranslateService } from '@ngx-translate/core';
import { Router, ActivatedRoute } from '@angular/router';
import { combineLatest } from 'rxjs';
import { filter, take } from 'rxjs/operators';

@Component({
  selector: 'app-marc-search',
  templateUrl: './marc-search.component.html',
  styleUrl: './marc-search.component.scss'
})
export class MarcSearchComponent implements OnInit {

  @ViewChild('dialogInput') inputElement!: ElementRef;


  maxAggCount = 3;

  savedMarcQueries$ = this.savedQueriesFacade.savedQueries$('marc');
  savedLoaded$ = this.savedQueriesFacade.loaded$;

  isSettingsOpen = false;

  showSaveQueryDialog = false;
  queryName: string = '';

  snackBarVisible: boolean = false;
  snackBarMessage = '';

  quantifierValues: MarcQuantifierType[] = [
    'at-least-one',
    'greater-than',
    'less-than',
    'exactly',
    'all'
  ];

  displayQuantifier = (value: MarcQuantifierType | undefined): string => {
    if (!value) return '';
    return this.translate.instant(`marcSearch.quantifier.${value}`);
  };

  displayLibrary = (libraryCode: string) => libraryCode.toUpperCase();
  displayBase = (opt: BaseOption) => (opt?.label || '').toUpperCase();

  displayIndicator = (opt: IndicatorOption | null): string => {
    if (!opt) return '';
    return opt.label;
  };

  displaySavedQuery = (q: PersistedQuery<MARCQuery> | any) => q?.label ?? '';


  indicatorDisplayMap: { [ruleId: string]: string } = {};

  showHelpDialog: boolean = false;
  shiftDown = false;

  resetKeys: any = {
    aggregation1: 0,
    aggregation2: 0,
    aggregation3: 0
  };

  invalidRuleIds = new Set<string>();
  submitted = false;

  selectedSavedQuery: PersistedQuery<MARCQuery> | null = null;

  constructor(
    public marcSearchService: MarcSearchService,
    public marcTranslateService: MARCTranslateService,
    private dropdownService: DropdownService,
    public savedQueriesFacade: SavedQueriesFacade,
    public auth: AuthService,
    public translate: TranslateService,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    if (!this.savedLoaded$.value) {
      this.savedQueriesFacade.load().subscribe();
    }

    const stored = this.marcSearchService.getBasesMultiEnabled();
    const hasMany = (this.marcSearchService.query.bases?.length ?? 0) > 1;
    this.marcSearchService.basesMultiEnabled = stored || hasMany;

    combineLatest([
      this.route.queryParams,
      this.savedLoaded$.pipe(filter(loaded => loaded))
    ]).pipe(take(1)).subscribe(([params, _]) => {
      const savedId = params['saved'];

      if (savedId) {
        this.savedMarcQueries$.pipe(take(1)).subscribe(queries => {
          const item = queries.find((q: any) => q.id === savedId);
          if (item && this.marcSearchService.activeSavedQueryId !== savedId) {
            this.onChooseSavedQuery(item, false);
          }
        });
      } else {
        this.marcSearchService.clearActiveSavedQuery();
        this.selectedSavedQuery = null;
      }
    });
  }

  onAddAggSlot() {
    if (this.marcSearchService.visibleAggsCount < 3) {
      this.marcSearchService.visibleAggsCount++;

      const newAgg = this.getAggByIndex(this.marcSearchService.visibleAggsCount - 1);

      if (newAgg) {
        setTimeout(() => {
          this.dropdownService.openDropdown(newAgg.id);
        }, 0);
      }
    }
  }

  onRemoveAggSlot(indexToRemove: number) {
    if (this.marcSearchService.visibleAggsCount > 0) {
      const q = this.marcSearchService.query;
      const aggs = [q.aggregation1, q.aggregation2, q.aggregation3];

      for (let i = indexToRemove; i < this.marcSearchService.visibleAggsCount - 1; i++) {
        aggs[i].fieldCode = aggs[i + 1].fieldCode;
        aggs[i].subfieldCode = aggs[i + 1].subfieldCode;
        aggs[i].userSelected = aggs[i + 1].userSelected;

        this.resetKeys[`aggregation${i + 1}`]++;
      }

      const lastVisibleIndex = this.marcSearchService.visibleAggsCount - 1;
      aggs[lastVisibleIndex].fieldCode = '';
      aggs[lastVisibleIndex].subfieldCode = '';
      aggs[lastVisibleIndex].userSelected = false;
      this.resetKeys[`aggregation${lastVisibleIndex + 1}`]++;

      this.marcSearchService.visibleAggsCount--;
      this.marcSearchService.query.modifiedAfterSearch = true;
    }
  }

  private getAggByIndex(index: number): MarcAggregation | null {
    const q = this.marcSearchService.query;
    if (index === 0) return q.aggregation1;
    if (index === 1) return q.aggregation2;
    if (index === 2) return q.aggregation3;
    return null;
  }

  private cleanAndValidateBeforeSearch(): boolean {
    const q = this.marcSearchService.query;

    q.groups = q.groups
      .map(g => {
        g.fields = g.fields.filter(f => (f.fieldCode || '').trim().length > 0);
        g.operator = g.fields.length > 1 ? g.operator : undefined;
        return g;
      })
      .filter(g => g.fields.length > 0);

    q.operator = q.groups.length > 1 ? q.operator : undefined;

    this.invalidRuleIds.clear();

    this.submitted = true;
    return this.invalidRuleIds.size === 0;
  }



  canShowQuantifier(group: MARCGroup, field: MARCField): boolean {
    if (!group.isQuantifierGroup) return false;

    return this.determineFieldType(field.fieldCode) === 'df'
      && !!field.fieldUserSelected;
  }

  private resetQuantifiersOutsideGroup(quantGroup: MARCGroup | null): void {
    const groups = this.marcSearchService.query.groups;

    for (const g of groups) {
      const isQuant = quantGroup && g.id === quantGroup.id;
      for (const f of g.fields ?? []) {
        if (!isQuant) {
          f.quantifierType = undefined;
          f.quantifierValue = null;
        }
      }
    }
  }


  onToggleBasesMulti(val: boolean) {
    this.marcSearchService.basesMultiEnabled = val;
    this.marcSearchService.setBasesMultiEnabled(val);
  }



  hasRuleError(ruleId: string): boolean {
    return this.submitted && this.invalidRuleIds.has(ruleId);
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

  onChangeToQuantifierGroup(groupId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;

    const groups = this.marcSearchService.query.groups;
    const idx = groups.findIndex(g => g.id === groupId);
    if (idx === -1) return;

    const target = groups[idx];

    if (target.isQuantifierGroup) {
      target.isQuantifierGroup = false;
      this.resetQuantifiersOutsideGroup(null);
      return;
    }

    if (target.fields.length > 1) {
      target.operator = 'AND';
    }
    groups.forEach(g => g.isQuantifierGroup = false);

    target.isQuantifierGroup = true;

    groups.splice(idx, 1);
    groups.unshift(target);

    this.ensureQuantifiersForGroup(target);

    this.resetQuantifiersOutsideGroup(target);
  }

  get quantifierGroup(): MARCGroup | null {
    return this.marcSearchService.query.groups.find(g => g.isQuantifierGroup) ?? null;
  }

  get normalGroups(): MARCGroup[] {
    return this.marcSearchService.query.groups.filter(g => !g.isQuantifierGroup);
  }

  get hasQuantifierGroup(): boolean {
    return !!this.quantifierGroup;
  }


  private setDefaultQuantifierOnField(field: MARCField): void {
    if (!field.quantifierType) {
      field.quantifierType = 'at-least-one';
      field.quantifierValue = null;
    }
  }

  private ensureQuantifiersForGroup(group: MARCGroup): void {
    for (const field of group.fields ?? []) {
      this.setDefaultQuantifierOnField(field);
    }
  }

  get visibleLibraries(): string[] {
    return this.marcSearchService.libraries;
  }

  get showLibraryDropdown(): boolean {
    return this.visibleLibraries.length > 1;
  }

  get totalBasesForSelectedLibrary(): number {
    const lib = (this.marcSearchService.query.library || '').toUpperCase();
    return (this.marcSearchService.librariesWithBasesAll[lib] || []).length;
  }

  get visibleBases(): BaseOption[] {
    return this.marcSearchService.bases;
  }

  get showBaseDropdown(): boolean {
    return this.visibleBases.length > 1;
  }

  get showBaseStatic(): boolean {
    return this.visibleBases.length === 1 && this.totalBasesForSelectedLibrary > 1;
  }

  get shouldShowBaseBlock(): boolean {
    return this.totalBasesForSelectedLibrary > 1;
  }

  get staticBaseOption(): BaseOption | null {
    return this.visibleBases.length === 1 ? this.visibleBases[0] : null;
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

    if (group?.isQuantifierGroup) {
      this.setDefaultQuantifierOnField(newField);
    }

    if (openDropdown) {
      setTimeout(() => {
        this.dropdownService.openDropdown(fieldId);
      }, 0);
    }
  }


  onChangeField(value: any, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;

    const field = this.findFieldById(fieldId);
    if (!field) return;

    field.fieldUserSelected = true;

    const newFieldCode: string = (value?.groupCode ?? '').trim();
    const newSubfieldCode: string = (value?.itemCode ?? '').trim();

    field.fieldCode = newFieldCode;

    const fieldType = this.determineFieldType(newFieldCode);

    if (!Array.isArray(field.rules) || field.rules.length === 0) {
      const newRule = new MarcRule(
        this.marcSearchService.generateRuleUniqueId(),
        newSubfieldCode,
        'equals',
        '',
        !!newSubfieldCode
      );

      field.rules = [newRule];

      if (fieldType === 'cf') {
        this.focusConditionInput(newRule);
      } else {
        if (newRule.subfieldCode) {
          this.focusConditionInput(newRule);
        } else {
          this.focusSubfieldDropdown(newRule);
        }
      }
      return;
    }

    const firstRule = field.rules[0];

    if (newSubfieldCode) {
      firstRule.subfieldCode = newSubfieldCode;
    } else {
      firstRule.subfieldCode = '';
    }
    if (fieldType === 'df' && !firstRule.subfieldCode) {
      this.focusSubfieldDropdown(firstRule);
    }

  }


  onClearField(fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const field = this.findFieldById(fieldId);

    if (field) {
      field.fieldUserSelected = false;
      field.fieldCode = '';
      field.rules = [];
      field.quantifierType = undefined;
      field.quantifierValue = null;
    }
  }

  determineFieldType(fieldCode: string) {
    return determineFieldType(fieldCode);
  }

  allRulesDisabled = (rules: MarcRule[] = []) =>
    rules.length > 0 && rules.every(r => r.disabled);

  isIndicatorSubfield(code: string | undefined | null): boolean {
    return (code || '').trim().toLowerCase().startsWith('ind');
  }


  onChangeSubfield(value: any, fieldId: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const field = this.findFieldById(fieldId);
    const rule = this.findRuleById(ruleId);

    if (rule && field) {
      rule.subfieldCode = value.itemCode !== '' ? value.itemCode : value.groupCode;
      console.log(rule.subfieldCode);

      rule.subfieldUserSelected = true;
      rule.expanded = false;
      if (!rule.comparison) {
        rule.comparison = 'equals';
      }

      this.focusConditionInput(rule);

      this.invalidRuleIds.delete(rule.id);
    }
  }

  private focusSubfieldDropdown(rule: MarcRule): void {
    setTimeout(() => {
      const subId = `${rule.id}-subfield`;
      this.dropdownService.openDropdown(subId);
      const inputId = `dropdown-input-${subId}`;
      const el = document.getElementById(inputId) as HTMLInputElement | null;
      el?.focus();
      el?.select?.();
    }, 0);
  }

  private focusConditionInput(rule: MarcRule): void {
    setTimeout(() => {
      if (this.isIndicatorSubfield(rule.subfieldCode)) {
        this.dropdownService.openDropdown(`indicator-${rule.id}`);
      } else {
        this.dropdownService.openDropdown(`autocompleter-${rule.id}`);
      }
    }, 0);
  }


  onClearSubfield(fieldId: string, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const field = this.findFieldById(fieldId);
    const rule = this.findRuleById(ruleId);

    if (rule && field) {
      rule.subfieldCode = '';
      rule.subfieldUserSelected = true;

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

  onOpenQuantifier(groupId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const group = this.marcSearchService.query.groups.find(group => group.id === groupId);
    const field = this.findFieldById(fieldId);
    if (group && field) {

      if (!field.quantifierType) {
        const hasInput = (field.rules ?? []).some(r => (r.input ?? '').trim().length > 0);
        field.quantifierType = hasInput ? 'at-least-one' : 'exists';
        field.quantifierValue = null;
      }
    }
  }

  onChangeFieldQuantifier(value: MarcQuantifierType, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const field = this.findFieldById(fieldId);
    if (!field) return;

    field.quantifierType = value;

    if (!this.quantifierRequiresValue(value)) {
      field.quantifierValue = null;
    }
  }

  quantifierRequiresValue(value: MarcQuantifierType | undefined): boolean {
    return value === 'greater-than' || value === 'less-than' || value === 'exactly';
  }

  onChangeFieldQuantifierValue(fieldId: string, raw: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const field = this.findFieldById(fieldId);
    if (!field) return;

    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      field.quantifierValue = parsed;
    } else if (raw === '') {
      field.quantifierValue = null;
    }
  }



  onAddRuleToField(groupId: string, fieldId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;

    const field = this.findFieldById(fieldId);
    if (!field) return;

    const newRule = new MarcRule(
      this.marcSearchService.generateRuleUniqueId(),
      '',
      'equals',
      '',
      false,
      false,
      false,
      false
    );
    field.rules.push(newRule);

    this.focusSubfieldDropdown(newRule);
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
      if (expanded) {
        rule.regex = false;
      }
    }
  }

  onChangeMatchCase(matchCase: boolean, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.matchCase = matchCase;
      if (matchCase) {
        rule.regex = false;
      }
    }
  }

  onChangeRegex(regex: boolean, ruleId: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.regex = regex;
      if (regex) {
        rule.matchCase = false;
      }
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

  onRemoveOrToggleRule(groupId: string, fieldId: string, ruleId: string, ev: MouseEvent) {
    const rule = this.findRuleById(ruleId);
    if (!rule) return;

    if (this.shiftDown || rule.disabled) {
      rule.disabled = !rule.disabled;
      this.marcSearchService.query.modifiedAfterSearch = true;
      return;
    }

    this.onRemoveRule(groupId, fieldId, ruleId);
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

    aggs[index].fieldCode = '';
    aggs[index].subfieldCode = '';
    aggs[index].userSelected = false;

    this.resetKeys[`aggregation${index + 1}`]++;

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


  onIndicatorSelected(option: IndicatorOption, rule: MarcRule) {
    rule.input = option?.value ?? '';
  }


  onChangeLibrary(lib: string) {
    this.marcSearchService.query.modifiedAfterSearch = true;
    this.marcSearchService.changeLibrary(lib);
  }


  getBasesTitle(): string {
    const codes = (this.marcSearchService.query.bases ?? []).filter(Boolean);
    if (!codes.length) return '';

    const toLabel = (code: string) => {
      const opt = this.marcSearchService.bases.find(b => b.code === code);
      return opt ? this.displayBase(opt) : (code || '').toUpperCase();
    };

    return codes.map(toLabel).join(', ');
  }

  get selectedBaseOptions(): BaseOption[] {
    const codes = this.marcSearchService.query.bases ?? [];
    return this.marcSearchService.bases.filter(b => codes.includes(b.code));
  }

  onChangeBases(items: BaseOption[]) {
    const codes = (items || []).map(i => i.code).filter(Boolean);
    this.marcSearchService.changeBases(codes);
  }

  onClearBaseSelection() {
    this.marcSearchService.changeBases([]);
  }


  onSearch() {
    const ok = this.cleanAndValidateBeforeSearch();
    if (!ok) {
      const firstErr = Array.from(this.invalidRuleIds)[0];
      setTimeout(() => {
        const el = document.getElementById(`${firstErr}-subfield`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 0);
      return;
    }

    this.marcSearchService.sortFieldFullCode = '';
    this.marcSearchService.sortOrder = undefined;
    this.marcSearchService.page = 1;

    // this.marcSearchService.searchPredefined().subscribe();
    this.marcSearchService.search().subscribe(() => { });
  }


  onChooseSavedQuery(tpl: PersistedQuery<MARCQuery> | any, updateUrl = true) {
    this.selectedSavedQuery = tpl;

    this.marcSearchService.activeSavedQueryId = tpl.id;
    this.marcSearchService.activeSavedQueryLabel = tpl.label;

    this.marcSearchService.setQueryFromTemplate(tpl.query);

    if (updateUrl) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { saved: tpl.id },
        queryParamsHandling: 'merge'
      });
    }
  }

  onOpenSaveQueryDialog() {
    this.showSaveQueryDialog = true;

    this.queryName = this.marcSearchService.activeSavedQueryLabel || '';

    setTimeout(() => {
      this.inputElement.nativeElement.focus();
    }, 0);
  }

  saveQueryAsNew() {
    const label = this.queryName.trim();
    if (!label) return;

    const copy = this.marcSearchService.deepCopyQuery(this.marcSearchService.query);

    this.savedQueriesFacade.save<MARCQuery>(label, 'marc', copy).subscribe({
      next: (savedItem) => {
        this.showSaveQueryDialog = false;

        if (savedItem) {
          this.marcSearchService.activeSavedQueryId = savedItem.id;
          this.marcSearchService.activeSavedQueryLabel = savedItem.label;

          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { saved: savedItem.id },
            queryParamsHandling: 'merge'
          });
        }

        this.snackBarMessage = `Dotaz "${label}" byl uložen jako nový.`;
        this.snackBarVisible = true;
        setTimeout(() => this.closeSnackBar(), 3000);
      },
      error: err => {
        console.error('Chyba při ukládání nového dotazu', err);
        alert('Chyba při ukládání.');
      }
    });
  }

  updateExistingQuery() {
    const label = this.queryName.trim();
    const id = this.marcSearchService.activeSavedQueryId;
    if (!label || !id) return;

    const copy = this.marcSearchService.deepCopyQuery(this.marcSearchService.query);

    this.savedQueriesFacade.update<MARCQuery>(id, label, 'marc', copy).subscribe({
      next: (updatedItem) => {
        this.showSaveQueryDialog = false;

        if (updatedItem) {
          this.marcSearchService.activeSavedQueryLabel = updatedItem.label;
        }

        this.snackBarMessage = `Změny v dotazu "${label}" byly uloženy.`;
        this.snackBarVisible = true;
        setTimeout(() => this.closeSnackBar(), 3000);
      },
      error: err => {
        console.error('Chyba při aktualizaci dotazu', err);
        alert('Chyba při ukládání změn.');
      }
    });
  }


  closeSnackBar() {
    this.snackBarVisible = false;
    this.snackBarMessage = '';
  }


  queryNameFilled() {
    return this.queryName.length !== 0;
  }

  selectAll(event: any) {
    event.target.select();
  }

  onCancelSearch() {
    this.marcSearchService.resetData();

    this.marcSearchService.clearActiveSavedQuery();
    this.selectedSavedQuery = null;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { saved: null },
      queryParamsHandling: 'merge'
    });
  }

  onOpenHelpDialog() {
    this.showHelpDialog = true;
  }

  closeAnyDialog() {
    this.showHelpDialog = false;
    this.showSaveQueryDialog = false;
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (this.showHelpDialog && event.key === 'Escape') {
      this.closeAnyDialog();
    }
    else if (event.key === 'Shift') {
      this.shiftDown = true;
    }

    if (event.key === 'Enter' && event.shiftKey) {
      event.preventDefault();
      this.onSearch();
    }
  }

  @HostListener('document:keydown.enter', ['$event'])
  onEnterKey(event: Event) {
    this.dropdownService.isAnyDropdownOpen()
    if (this.showSaveQueryDialog) {
      if (!this.queryNameFilled()) return;

      if (this.marcSearchService.activeSavedQueryId) {
        this.updateExistingQuery();
      } else {
        this.saveQueryAsNew();
      }
    }
  }

  @HostListener('document:keyup', ['$event'])
  onDocKeyUp(e: KeyboardEvent) {
    if (e.key === 'Shift') this.shiftDown = false;
  }

  @HostListener('document:click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;

    if (clickedElement.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }

    if (!clickedElement.closest('.settings-dropdown')) {
      this.isSettingsOpen = false;
    }
  }

}
