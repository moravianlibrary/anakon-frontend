import { Component, HostListener, OnInit } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusGroup, KrameriusQuery, KrameriusRule } from '../../../models/kramerius-query.model';
import { DropdownService } from '../../../services/dropdown.service';
import { ApiKrameriusService } from '../../../services/kramerius-api.service';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { KrameriusTranslateService } from '../../../services/kramerius-translate.service';
import { PersistedQuery, SavedQueriesFacade } from '../../../services/saved-queries-facade.service';
import { ActivatedRoute, Router } from '@angular/router';
import { combineLatest } from 'rxjs';
import { filter, take } from 'rxjs/operators';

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

  selectedSavedQuery: PersistedQuery<KrameriusQuery> | null = null;

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService,
    public apiKramerius: ApiKrameriusService,
    public krTranslate: KrameriusTranslateService,
    public savedQueriesFacade: SavedQueriesFacade,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    if (!this.savedLoaded$.value) {
      this.savedQueriesFacade.load().subscribe();
    }

    combineLatest([
      this.route.queryParams,
      this.savedLoaded$.pipe(filter(loaded => loaded))
    ]).pipe(take(1)).subscribe(([params, _]) => {
      const savedId = params['saved'];

      if (savedId) {
        this.savedKramQueries$.pipe(take(1)).subscribe(queries => {
          const item = queries.find(q => q.id === savedId);
          if (item && this.krameriusService.activeSavedQueryId !== savedId) {
            this.onChooseSavedQuery(item, false);
          }
        });
      } else {
        this.krameriusService.clearActiveSavedQuery();
        this.selectedSavedQuery = null;
      }
    });
  }

  onChooseSavedQuery(item: PersistedQuery<KrameriusQuery>, updateUrl = true) {
    this.selectedSavedQuery = item;

    this.krameriusService.activeSavedQueryId = item.id;
    this.krameriusService.activeSavedQueryLabel = item.label;

    const hydrated = KrameriusQuery.fromJson({
      id: item.id,
      created: item.created,
      lastModified: item.lastModified,
      label: item.label,
      query: item.query
    });
    this.krameriusService.processSelectedQuery(hydrated);

    if (updateUrl) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { saved: item.id },
        queryParamsHandling: 'merge'
      });
    }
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
    this.krameriusService.clearActiveSavedQuery();
    this.selectedSavedQuery = null;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { saved: null },
      queryParamsHandling: 'merge'
    });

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
      modifiedAfterSearch: false,
      showTranslatedColumns: false,
      showTranslatedRows: false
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
      modifiedAfterSearch: false,
      showTranslatedColumns: false,
      showTranslatedRows: false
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

  onRuleKeySelected(ev: { code: string; translate: boolean }, ruleId: string): void {
    const rule = this.findRuleById(ruleId);
    if (!rule) return;

    const def = this.krTranslate.getDefinition(ev.code);
    if (!def) {
      rule.key = ev.code || '';
      rule.showTranslatedKey = false;
      return;
    }

    const prevDef = this.krTranslate.getDefinition(rule.key);

    rule.key = def.code;
    rule.inputType = def.inputType;
    rule.isRange = def.isRange;
    rule.comparison = 'equals';
    rule.userSelected = true;

    rule.showTranslatedKey = ev.translate;

    if (prevDef?.valueType !== def.valueType) {
      rule.value = null;
      rule.regex = false;
      if (def.valueType === 'boolean') rule.value = true;
    }

    if (def.valueSource === 'static') {
      this.krTranslate.loadValueOptions(def.code).subscribe(opts => rule.valueOptions = opts || []);
    }

    const hasValue = this.hasNonEmptyValue(rule.value);
    const sameType = prevDef?.valueType === def.valueType;
    if (!(sameType && hasValue)) this.focusRuleValueControl(rule.id, def.inputType);
  }

  /** výběr položky z dropdownu – do value jde vždy kód */
  onRuleValueSelected(
    ev: { code: string; title?: string; translate: boolean },
    ruleId: string
  ): void {
    const rule = this.findRuleById(ruleId);
    if (!rule) return;

    const code = ev.code || ev.title || '';

    rule.value = code;

    rule.showTranslatedValue = ev.translate;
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
  handleKeyboardEvents(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closeAnyDialog();
      return;
    }

    if (event.key === 'Shift') {
      this.shiftDown = true;
      return;
    }

    if (event.key === 'Enter' && event.shiftKey) {
      event.preventDefault();
      this.onSearch();
    }
  }

  @HostListener('document:keyup', ['$event'])
  handleKeyUpEvents(event: KeyboardEvent): void {
    if (event.key === 'Shift') {
      this.shiftDown = false;
    }
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const el = event.target as HTMLElement;
    if (el.classList.contains('dialog-background') || el.classList.contains('dialog-background-library')) {
      this.closeAnyDialog();
    }
  }
}
