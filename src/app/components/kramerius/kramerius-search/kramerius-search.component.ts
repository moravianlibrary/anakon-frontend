import { Component, HostListener, OnInit } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusGroup, KrameriusQuery, KrameriusRule } from '../../../models/kramerius-query.model';
import { DropdownService } from '../../../services/dropdown.service';
import { ApiKrameriusService } from '../../../services/kramerius-api.service';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { KrameriusTranslateService } from '../../../services/kramerius-translate.service';
import { PersistedQuery, SavedQueriesFacade } from '../../../services/saved-queries-facade.service';

@Component({
  selector: 'app-kramerius-search',
  templateUrl: './kramerius-search.component.html',
  styleUrl: './kramerius-search.component.scss'
})
export class KrameriusSearchComponent implements OnInit {

  displayLibraryIndex = (library: KrameriusLibrary | undefined): string => {
    return library?.name || '';
  };

  displayRows = (row: string) => {
    return row;
  };

  trackByCode = (_: number, lib: KrameriusLibrary) => lib.code;

  displaySavedQuery = (query: KrameriusQuery) => query.label;

  showHelpDialog: boolean = false;

  savedKramQueries$ = this.savedQueriesFacade.savedQueries$('kramerius');
  savedLoaded$ = this.savedQueriesFacade.loaded$;

  shiftDown = false;

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService,
    public apiKramerius: ApiKrameriusService,
    public krTranslate: KrameriusTranslateService,
    public savedQueriesFacade: SavedQueriesFacade

  ) { }

  ngOnInit(): void {
    if (!this.savedLoaded$.value) {
      this.savedQueriesFacade.load().subscribe();
    }
  }

  onChooseSavedQuery(item: PersistedQuery<KrameriusQuery>) {
    const hydrated = KrameriusQuery.fromJson({
      id: item.id,
      created: item.created,
      lastModified: item.lastModified,
      label: item.label,
      query: item.query
    });
    this.krameriusService.processSelectedQuery(hydrated);
  }

  get lastGroupHasNoRules(): boolean {
    const groups = this.krameriusService?.query?.groups ?? [];
    if (groups.length === 0) return true;
    const last = groups[groups.length - 1];
    return (last?.rules?.length ?? 0) === 0;
  }



  onDateRangeChanged(event: { from: number | null; to: number | null; }) {
    // this.krameriusService.dateRangeChanged(event, 'year');
  }

  findRuleById(ruleId: string): KrameriusRule | undefined {
    for (const group of this.krameriusService.query.groups) {
      const rule = group.rules.find(r => r.id === ruleId);
      if (rule) {
        return rule;
      }
    }
    return undefined;
  }

  onAddGroup(openDropdown = true) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const newGroup: KrameriusGroup = {
      id: this.krameriusService.generateGroupUniqueId(),
      rules: [],
      operator: undefined
    };

    this.krameriusService.query.groups.push(newGroup);

    const groupWithOperator = this.krameriusService.query.groups.find(group => group.operator !== undefined);
    if (groupWithOperator && this.krameriusService.query.operator === undefined) {
      this.krameriusService.query.operator = groupWithOperator.operator === 'AND' ? 'OR' : 'AND';
    }

    if (this.krameriusService.query.operator === undefined && this.krameriusService.query.groups.length > 1) {
      this.krameriusService.query.operator = 'OR';
    }

    this.onAddRule(newGroup.id, openDropdown);
  }

  onRemoveGroup(groupId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.groups = this.krameriusService.query.groups.filter(group => group.id !== groupId);
    if (this.krameriusService.query.groups.length <= 1) {
      this.krameriusService.query.operator = undefined;
    }
  }


  onAddRule(groupId: string, openDropdown = true) {
    const ruleId = this.krameriusService.generateRuleUniqueId();
    this.krameriusService.query.modifiedAfterSearch = true;

    const newRule: KrameriusRule = new KrameriusRule(
      ruleId,
      '',
      'text',
      false,
      '',
      'text',
      'equals',
      false
    );

    const group = this.krameriusService.query.groups.find(group => group.id === groupId);

    if (group !== undefined) {
      group.rules.push(newRule);
      if (group.rules.length > 1 && group.operator === undefined) {
        group.operator = 'AND';
      }
    }

    if (openDropdown) {
      setTimeout(() => {
        this.dropdownService.openDropdown("kramerius-rule-key-" + ruleId);
      }, 0);
    }
  }


  onChangeRule(value: any, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.userSelected = true;
      rule.key = value;
    }
  }

  onRemoveOrToggleRule(groupId: string, ruleId: string, ev: MouseEvent) {
    const rule = this.findRuleById(ruleId);
    if (!rule) return;

    if (this.shiftDown || rule.disabled) {
      rule.disabled = !rule.disabled;
      this.krameriusService.query.modifiedAfterSearch = true;
      return;
    }

    this.onRemoveRule(groupId, ruleId);
  }

  onRemoveRule(groupId: string, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const group = this.krameriusService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.rules = group.rules.filter(rule => rule.id !== ruleId);
      if (group.rules.length <= 1) {
        group.operator = undefined;
      }
    }
  }

  onChangeOperator(groupId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const group = this.krameriusService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.operator = group.operator === 'AND' ? 'OR' : 'AND';
    }
  }

  onChangeQueryOperator() {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.operator = this.krameriusService.query.operator === 'AND' ? 'OR' : 'AND';
  }

  onEnterAutocompleterTerm(inputTerm: string, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = inputTerm;
    }
  }

  onEnterDropdownTerm(inputTerm: string, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = inputTerm;
    }
  }

  onChangeComparison(ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);
    const value = rule?.comparison === 'equals' ? 'not-equals' : 'equals';
    if (rule) {
      rule.comparison = value;
    }
  }

  onToggleRuleRange(toggle: boolean, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;

    const rule = this.findRuleById(ruleId);
    if (!rule) return;

    const t = rule.inputType;
    const base: 'date' | 'number' | null =
      (t === 'date' || t === 'range:date') ? 'date' :
        (t === 'number' || t === 'range:number') ? 'number' :
          null;

    if (base === null) {
      return;
    }

    rule.inputType = toggle
      ? (base === 'date' ? 'range:date' : 'range:number')
      : (base === 'date' ? 'date' : 'number');

    if (toggle) rule.value = { from: rule.value, to: null };
    else rule.value = rule.value?.from || null;
  }


  onCancelQuery() {
    this.krameriusService.query = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      libraryCode: '',
      rows: this.krameriusService.krameriusIndexesName,
      librariesCodes: [],
      columns: '',
      tableFields: [],
      modifiedAfterSearch: false
    };

    this.krameriusService.searchedQuery = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      libraryCode: '',
      rows: this.krameriusService.krameriusIndexesName,
      librariesCodes: [],
      columns: '',
      tableFields: [],
      modifiedAfterSearch: false
    };
  }

  onSearch() {
    this.krameriusService.searchQuery();
  }

  private hasNonEmptyValue(v: any): boolean {
    if (v === null || v === undefined) return false;
    if (typeof v === 'boolean') return true;
    if (typeof v === 'number') return !Number.isNaN(v);
    if (typeof v === 'string') return v.trim().length > 0;
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === 'object') return Object.keys(v).length > 0;
    return !!v;
  }

  private focusRuleValueControl(ruleId: string, inputType: string): void {
    const componentIdMap: Record<string, string> = {
      'dropdown': `rule-value-dropdown-${ruleId}`,
      'autocompleter': `rule-auto-${ruleId}`,
    };

    if (inputType === 'dropdown' || inputType === 'autocompleter') {
      const compId = componentIdMap[inputType];
      if (compId) {
        setTimeout(() => {
          this.dropdownService.openDropdown(compId)
            , 0
        })
      }
      return;
    }

    if (inputType === 'text') {
      const hostId = `rv-${ruleId}-text`;
      setTimeout(() => {
        const host = document.getElementById(hostId);
        const innerInput = host?.querySelector('input') as (HTMLInputElement | null);
        innerInput?.focus?.();
      }, 0);
      return;
    }

    const elementIdMap: Record<string, string> = {
      'number': `rv-${ruleId}-number`,
      'toggle': `rv-${ruleId}-toggle`,
      'date': `rv-${ruleId}-date`,
      'range:number': `rv-${ruleId}-range-from-number`,
      'range:date': `rv-${ruleId}-range-from-date`,
    };

    const elId = elementIdMap[inputType];
    if (!elId) return;

    setTimeout(() => {
      const el = document.getElementById(elId) as (HTMLElement | null);
      el?.focus?.();
    });
  }

  onChangeRegex(regex: boolean, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.regex = regex;
    }
  }

  onRuleKeySelected(value: any, ruleId: string): void {
    const rule = this.findRuleById(ruleId);
    if (!rule) return;

    const def = this.krTranslate.getDefinition(value.itemTitle);
    if (!def) {
      rule.key = value.itemTitle || '';
      rule.showTranslatedKey = false;
      return;
    }

    const prevDef = this.krTranslate.getDefinition(rule.key);

    rule.key = def.code;
    rule.inputType = def.inputType;
    rule.isRange = def.isRange;
    rule.comparison = 'equals';
    rule.userSelected = true;

    const selectedItem = this.krameriusService.ruleKeyItems.find(i =>
      i.code === def.code && i.title === value.itemTitle
    );

    rule.showTranslatedKey = !!selectedItem?.translate;

    if (prevDef?.valueType !== def.valueType) {
      rule.value = null;
      rule.regex = false;

      if (def.valueType === 'boolean') {
        rule.value = true;
      }
    }

    if (def.valueSource === 'static') {
      this.krTranslate
        .loadValueOptions(def.code)
        .subscribe(opts => rule.valueOptions = opts || []);
    }

    const hasValue = this.hasNonEmptyValue(rule.value);
    const sameType = prevDef?.valueType === def.valueType;
    const shouldFocus = !(sameType && hasValue);
    if (shouldFocus) {
      this.focusRuleValueControl(rule.id, def.inputType);
    }
  }


  getRuleValueTitle(rule: KrameriusRule): string {
    if (!rule.showTranslatedValue) return '';
    if (!rule.valueOptions || !rule.value) return '';

    const item = rule.valueOptions.find(i => i.code === rule.value);
    return item?.title || '';
  }

  /** výběr položky z dropdownu – do value jde vždy kód */
  onRuleValueSelected(
    ev: { groupCode: string; itemCode?: string },
    ruleId: string
  ): void {
    const rule = this.findRuleById(ruleId);
    if (!rule) return;

    const code = ev.itemCode || ev.groupCode || '';

    rule.value = code;
  }

  onRuleValueTitleSelected(
    ev: { groupTitle: string; itemTitle?: string },
    ruleId: string
  ): void {
    const rule = this.findRuleById(ruleId);
    if (!rule) return;

    const title = ev.itemTitle || '';

    const opts = rule.valueOptions || [];
    const matched = opts.find(i => i.title === title);
    rule.showTranslatedValue = !!matched && !!matched.translate;
  }



  /** smazání hodnoty */
  onClearRuleValue(ruleId: string): void {
    const rule = this.findRuleById(ruleId);
    if (!rule) return;
    rule.value = '';
    rule.showTranslatedValue = false;
  }


  onOpenHelpDialog() {
    this.showHelpDialog = true;
  }

  closeAnyDialog() {
    this.showHelpDialog = false;
  }

  getAutocompleteLibraries(): KrameriusLibrary[] {
    if (this.krameriusService.query.libraryCode) {
      const lib = this.krameriusService.allLoadedLibraries
        .find(l => l.code === this.krameriusService.query.libraryCode);
      return lib ? [lib] : [];
    }
    return this.krameriusService.selectedLibrariesData;
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (this.showHelpDialog && event.key === 'Escape') {
      this.closeAnyDialog();
    }
  }


  @HostListener('document:keydown', ['$event'])
  onDocKeyDown(e: KeyboardEvent) {
    if (e.key === 'Shift') this.shiftDown = true;
  }

  @HostListener('document:keyup', ['$event'])
  onDocKeyUp(e: KeyboardEvent) {
    if (e.key === 'Shift') this.shiftDown = false;
  }


  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const el = event.target as HTMLElement;
    if (el.classList.contains('dialog-background') || el.classList.contains('dialog-background-library')) {
      this.closeAnyDialog();
    }
  }

}
