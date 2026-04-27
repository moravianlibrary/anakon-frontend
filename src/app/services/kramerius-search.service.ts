import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, Subject, of, throwError } from 'rxjs';
import { catchError, map, switchMap, take } from 'rxjs/operators';
import { ActiveFilter } from '../models/kramerius-active-filter.model';
import { KrameriusLibrary } from '../models/kramerius-library.model';
import { KrameriusGroup, KrameriusQuery, KrameriusRule, RuleDefinition } from '../models/kramerius-query.model';
import { ApiKrameriusService } from './kramerius-api.service';
import { LocalStorage } from '../utils/local-storage.service';
import { KrameriusTranslateService } from './kramerius-translate.service';
import { TranslateDropdownItem } from '../models/structured-dropdown-group.model';
import { SaveQueryService } from './save-query.service';

@Injectable({
  providedIn: 'root',
})
export class KrameriusSearchService {

  versionToFilter = '7';

  allLoadedLibraries: KrameriusLibrary[] = [];
  selectedLibrariesData: KrameriusLibrary[] = [];

  librariesSelectionChangedSubject = new Subject<void>();
  librariesSelectionChanged$ = this.librariesSelectionChangedSubject.asObservable();

  libraryDialogOpenSubject = new Subject<void>();
  libraryDialogOpen$ = this.libraryDialogOpenSubject.asObservable();

  allLibrariesLoadedSubject = new Subject<void>();
  allLibrariesLoaded$ = this.allLibrariesLoadedSubject.asObservable();

  private allLibrariesDataLoadedSubject = new Subject<void>();
  allLibrariesDataLoaded$ = this.allLibrariesDataLoadedSubject.asObservable();

  private aggLibraryLoadedSubject = new Subject<void>();
  aggLibraryLoaded$ = this.aggLibraryLoadedSubject.asObservable();

  rowsFacetName: string = '';
  rowsFacetValues: string[] = [];
  colsFacetName: string = '';
  colsFacetValues: string[] = [];

  doubleAggsLibrary: KrameriusLibrary;
  recordsLibrary: KrameriusLibrary;

  doubleAggRowFilter: ActiveFilter | null = null;
  doubleAggColFilter: ActiveFilter | null = null;

  public diagnosticsRawFq: string | null = null;

  libsInColumns = false;
  multiAggData: Record<string, Record<string, number>> = {};

  allDialogLibrariesSelected: boolean = false;

  showSaveQueryDialog: boolean = false;

  recordsTableSortingColumn: string = '';
  sortOrder: 'asc' | 'desc' | undefined;
  tableRecordsLoading: boolean = false;
  tableDoubleAggsLoading: boolean = false;

  tableRecordsError: string | null = null;
  tableDoubleAggsError: string | null = null;
  tableDoubleAggsNoResults = false;

  solrDataForTable: any[] = [];
  solrResults: any[] = [];
  solrFamilyResults: any[] = [];
  doubleAggsData: Record<string, Record<string, number>> = {};

  page: number = 1;
  itemsPerPage: number = 100;
  resultsCount: number = 0;

  currentRecordIndex: number = 0;
  currentSolrRecord: any = undefined;
  currentRecordPid: string = '';

  lastFormattedFilters: any[] = [];

  visibleView: 'search' | 'aggs-multi' | 'aggs-double' | 'records' = 'search';
  previousView: 'search' | 'aggs-multi' | 'aggs-double' = 'search';

  krameriusIndexesName: string = 'Kramerius';
  ruleKeyItems: TranslateDropdownItem[] = [];
  ruleKeyAddColumnItems: TranslateDropdownItem[] = [];
  ruleKeyAggItems: TranslateDropdownItem[] = [];
  ruleKeyAggItemsWithoutKramerius: TranslateDropdownItem[] = [];
  structuredLibraries: TranslateDropdownItem[] = [];

  showGridView: boolean = false;

  activeSavedQueryId: string | null = null;
  activeSavedQueryLabel: string | null = null;



  private valueOptionsCache = new Map<string, TranslateDropdownItem[]>();


  public pendingLibrariesCodes: string[] | null = null;

  private readonly TOTAL_KEY = '__TOTAL__';
  private readonly TOTAL_LABEL = 'Celkem';

  private readonly COLUMNS_LS_KEY = 'kramerius.table.columns';
  private readonly SELECTED_LIBRARY_CODE_LS_KEY = 'kramerius.selectedLibraryCode';
  private readonly LAST_PICK_MODE_LS_KEY = 'kramerius.lastPickMode';

  private readonly DEFAULT_TABLE_COLUMNS: string[] = [
    'pid', 'root.title', 'title.search', 'date.str', 'model', 'url'
  ];

  recordsTableColumns: string[] = this.loadColumnsFromStorageOrDefault();


  query: KrameriusQuery = {
    id: 'new-kr-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    libraryCode: '',
    rows: this.krameriusIndexesName,
    librariesCodes: [],
    columns: '',
    tableFields: [...this.DEFAULT_TABLE_COLUMNS],
    modifiedAfterSearch: false,
    showTranslatedColumns: false,
    showTranslatedRows: false
  };

  searchedQuery: KrameriusQuery = {
    id: 'searched-kr-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    libraryCode: '',
    rows: this.krameriusIndexesName,
    librariesCodes: [],
    columns: '',
    tableFields: [...this.DEFAULT_TABLE_COLUMNS],
    modifiedAfterSearch: false,
    showTranslatedColumns: false,
    showTranslatedRows: false
  };

  queryForSaving: KrameriusQuery = {
    id: 'searched-kr-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    libraryCode: '',
    rows: this.krameriusIndexesName,
    librariesCodes: [],
    columns: '',
    tableFields: [...this.DEFAULT_TABLE_COLUMNS],
    modifiedAfterSearch: false,
    showTranslatedColumns: false,
    showTranslatedRows: false
  };


  private idRuleCounter = 0;
  private idGroupCounter = 0;

  constructor(
    private http: HttpClient,
    public apiKramerius: ApiKrameriusService,
    private krTranslate: KrameriusTranslateService,
    private saveQueryService: SaveQueryService) { }


  loadAllLibraries(): Observable<any[]> {
    return this.apiKramerius.getLibrariesFromRegistr().pipe(
      map((libraries: any[]) =>
        libraries.filter(
          (library) =>
            library.version && library.version.split('.')[0] === this.versionToFilter && library.code !== 'k7test' && library.code !== 'snk'
        )
      )
    );
  }


  setVisibleView(next: 'search' | 'aggs-multi' | 'aggs-double' | 'records'): void {
    if (next === 'records' && this.visibleView !== 'records') {
      this.previousView = this.visibleView as ('search' | 'aggs-multi' | 'aggs-double');
    }
    this.visibleView = next;

    // if (this.visibleView === 'search') {
    //   this.query = this.searchedQuery;
    // }
  }

  saveLibraryDialogSelection(libraryDialogSelectedLibrariesCopy: any[]) {
    this.selectedLibrariesData = [...libraryDialogSelectedLibrariesCopy];

    const selectedLibraryCodes = this.selectedLibrariesData.map(library => library.code).join(',');
    LocalStorage.setStringProperty('selectedLibraryCodes', selectedLibraryCodes);
    this.query.librariesCodes = this.selectedLibrariesData.map(library => library.code);

    LocalStorage.setStringProperty(this.LAST_PICK_MODE_LS_KEY, 'multi');

    this.librariesSelectionChangedSubject.next();
  }



  private applyLibrariesCodes(codes: string[] | null | undefined) {
    const list = Array.isArray(codes) ? codes.filter(Boolean) : [];

    const apply = () => {
      this.selectedLibrariesData = this.allLoadedLibraries.filter(l => list.includes(l.code));
      this.query.librariesCodes = [...list];
      this.allDialogLibrariesSelected = this.selectedLibrariesData.length === this.allLoadedLibraries.length;
      this.librariesSelectionChangedSubject.next();
    };

    if (!this.allLoadedLibraries || this.allLoadedLibraries.length === 0) {
      this.allLibrariesLoaded$.pipe(take(1)).subscribe(() => apply());
    } else {
      apply();
    }
  }

  initSelectedLibrariesFallback(): void {
    if ((this.query.librariesCodes?.length ?? 0) > 0 || (this.query.libraryCode ?? '') !== '') return;

    const lastMode = LocalStorage.getStringProperty(this.LAST_PICK_MODE_LS_KEY);

    if (lastMode === 'single') {
      const code = LocalStorage.getStringProperty(this.SELECTED_LIBRARY_CODE_LS_KEY);
      if (code) {
        this.query.libraryCode = code;

        this.query.rows = '';
        this.query.columns = '';
        return;
      }
    }

    const selectedLibraryCodes = LocalStorage.getStringProperty('selectedLibraryCodes');
    if (selectedLibraryCodes) {
      const codes = selectedLibraryCodes.split(',').filter(Boolean);
      this.applyLibrariesCodes(codes);
    } else {
      this.applyLibrariesCodes(this.allLoadedLibraries.map(l => l.code));
    }
  }

  private buildThumbUrl(pid: string, lib?: KrameriusLibrary): string {
    const L = lib || this.recordsLibrary;
    if (!L?.url || !pid) return '';
    const base = L.url.replace(/\/+$/, '');
    return `${base}/search/api/client/v7.0/items/${pid}/image/thumb`;
  }

  getThumbnailPair(result: any): { primary: string; fallback?: string } {
    const model = (result?.model || '').toString().toLowerCase();
    const pid = result?.pid || result?.doc?.pid;
    const rootPid = result?.rootPid || result?.doc?.['root.pid'];

    if (model === 'page') {
      return {
        primary: this.buildThumbUrl(pid),
        fallback: rootPid ? this.buildThumbUrl(rootPid) : undefined
      };
    }

    return {
      primary: rootPid ? this.buildThumbUrl(rootPid) : this.buildThumbUrl(pid),
      fallback: pid ? this.buildThumbUrl(pid) : undefined
    };
  }

  getThumbnail(result: any): string {
    return this.getThumbnailPair(result).primary;
  }

  clearActiveSavedQuery() {
    this.activeSavedQueryId = null;
    this.activeSavedQueryLabel = null;
  }

  onShowSaveQueryDialog() {

    this.queryForSaving = this.deepCopyQuery(this.query);
    this.showSaveQueryDialog = true;
  }

  private historyLabelNow(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }


  private hydrateRuleUIMetadata(q: KrameriusQuery): void {
    const toNum = (v: any): number | null => {
      if (v === null || v === undefined || v === '') return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };

    const toRangeShape = (
      raw: any,
      kind: 'number' | 'date'
    ): { from: number | string | null; to: number | string | null } => {

      if (raw && typeof raw === 'object' && ('from' in raw || 'to' in raw)) {
        return kind === 'number'
          ? { from: toNum(raw.from), to: toNum(raw.to) }
          : { from: raw.from ?? null, to: raw.to ?? null };
      }

      if (Array.isArray(raw)) {
        const [a, b] = raw;
        return kind === 'number'
          ? { from: toNum(a), to: toNum(b) }
          : { from: a ?? null, to: b ?? null };
      }

      if (raw === null || raw === undefined || raw === '') {
        return { from: null, to: null };
      }

      return kind === 'number'
        ? { from: toNum(raw), to: toNum(raw) }
        : { from: String(raw), to: String(raw) };
    };

    for (const g of q.groups ?? []) {
      for (const r of g.rules ?? []) {
        if (!r?.key) continue;

        const def = this.krTranslate.getDefinition(r.key);
        if (!def) continue;

        let inputType = def.inputType || r.inputType;
        const code = (def.code ?? '').toString();

        const looksRangeByCode =
          /\b(start|min|end|max)\b/i.test(code) ||
          code.includes(',');

        const defIsRange = !!def.isRange || looksRangeByCode;

        if (r.inputType === 'range:number' || r.inputType === 'range:date') {
          inputType = r.inputType;
        } else {
          if (inputType === 'number' && defIsRange) inputType = 'range:number';
          if (inputType === 'date' && defIsRange) inputType = 'range:date';
        }

        r.inputType = inputType as any;
        r.isRange = (inputType?.startsWith('range:') ?? false) || !!def.isRange;
        r.userSelected = r.userSelected ?? true;
        r.regex = (r.regex === true || r.regex.toString() === 'true') ? true : false;

        if (r.comparison !== 'equals' && r.comparison !== 'not-equals') {
          r.comparison = 'equals';
        }

        switch (r.inputType) {
          case 'toggle': {
            if (r.value === null || r.value === undefined) r.value = true;
            r.value = r.value === true || r.value === 'true';
            break;
          }
          case 'range:number': {
            r.value = toRangeShape(r.value, 'number');
            break;
          }
          case 'range:date': {
            r.value = toRangeShape(r.value, 'date');
            break;
          }
          case 'number': {
            const n = toNum(r.value);
            r.value = n ?? null;
            break;
          }
          case 'date': {
            if (r.value && typeof r.value === 'object') {
              const v = (r.value.from ?? r.value.to ?? '').toString();
              r.value = v;
            } else {
              r.value = (r.value ?? '').toString();
            }
            break;
          }
          default: {
            if (r.value === null || r.value === undefined) r.value = '';
            r.value = String(r.value);
          }
        }

        if (def.valueSource === 'static' && def.code) {
          const cached = this.valueOptionsCache.get(def.code);
          if (cached) {
            r.valueOptions = cached;
          } else {
            this.krTranslate.loadValueOptions(def.code).subscribe(opts => {
              const arr = opts || [];
              this.valueOptionsCache.set(def.code, arr);
              r.valueOptions = arr;
            });
          }
        } else {
          r.valueOptions = undefined;
        }
      }
    }
  }

  processSelectedQuery(query: KrameriusQuery) {
    this.searchedQuery = new KrameriusQuery(
      'searched-kr-query', '', '', '', [], undefined, '',
      this.krameriusIndexesName, [], '', [], false
    );

    this.page = 1;
    this.itemsPerPage = 50;
    this.query = query;

    this.hydrateRuleUIMetadata(this.query);

    this.applyLibrariesCodes(query.librariesCodes ?? []);

    this.visibleView = 'search';
    this.previousView = 'search';

    const maxGroupId = Math.max(...(query.groups ?? []).map(g => Number(String(g.id).split('-').pop()) || 0), 0);
    const maxRuleId = Math.max(...(query.groups ?? []).flatMap(g => (g.rules ?? []).map(r => Number(String(r.id).split('-').pop()) || 0)), 0);

    this.idGroupCounter = maxGroupId + 1;
    this.idRuleCounter = maxRuleId + 1;
  }

  private splitCodes(codesOrEmpty: string | undefined | null): string[] {
    return (codesOrEmpty ?? '')
      .split(/\s*,\s*/)
      .map(x => x.trim())
      .filter(Boolean);
  }

  private toNumber(v: any): number | null {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    if (s === '') return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }


  private negate(expr: string) { return `*:* AND -(${expr})`; }

  private exists(field: string) { return `${field}:[* TO *]`; }

  private quote(s: string) { return `"${this.escapeSolrQuery(s)}"`; }

  private isQuoted(raw: string): boolean {
    return raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"');
  }

  private stripOuterQuotes(raw: string): string {
    return this.isQuoted(raw) ? raw.slice(1, -1) : raw;
  }

  private escapeSolrKeepWildcards(s: string): string {
    return s.replace(/([+\-!(){}\[\]^"~:\\/]|&&|\|\|)/g, '\\$1');
  }

  private wildcardToRegex(raw: string): string {
    const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return '/' + escaped.replace(/\\\*/g, '.*').replace(/\\\?/g, '.') + '/';
  }

  private toStartEnd(codes: string[]): { start: string; end: string } | null {
    if (codes.length < 2) return null;
    const findBy = (re: RegExp) => codes.find(c => re.test(c));
    const start = findBy(/\b(start|min)\b/i);
    const end = findBy(/\b(end|max)\b/i);
    if (start && end) return { start, end };
    const [first, second] = codes;
    return { start: second, end: first };
  }

  private numericOrDateRangeExpr(field: string, from: string | number | null, to: string | number | null): string | null {
    if (from == null && to == null) return null;
    if (from != null && to != null) return `${field}:[${from} TO ${to}]`;
    if (from != null) return `${field}:[${from} TO *]`;
    return `${field}:[* TO ${to}]`;
  }

  // ======== datum helpery ========
  private isISODateOnly(s: string) { return /^\d{4}-\d{2}-\d{2}$/.test(s); }

  private toDayStartZ(s: string) { return this.isISODateOnly(s) ? `${s}T00:00:00Z` : s; }

  private toDayEndZ(s: string) { return this.isISODateOnly(s) ? `${s}T23:59:59.999Z` : s; }

  private mapDisplayToCodeIfPossible(rule: KrameriusRule, definition: any, value: string): string {
    const options = rule.valueOptions ?? [];
    const lower = value.toLowerCase();
    const hit = options.find(i => i?.code?.toLowerCase() === lower);

    if (hit?.code) {
      return hit.code;
    }

    if (definition?.code === 'languages.facet') {
      const m = /^krameriusLanguages\.(.+)$/.exec(value);
      if (m && m[1]) {
        return m[1];
      }
    }

    return value;
  }


  // ======== handler pro rule ========
  private buildFilterForRule(rule: KrameriusRule): string | null {
    const definition = this.krTranslate.getDefinition(rule.key);
    const fieldRaw = definition ? (definition.code || rule.key) : rule.key;

    if (!fieldRaw) return null;

    const fieldCodes = this.splitCodes(fieldRaw);
    const singleField = fieldCodes[0];
    const startEnd = this.toStartEnd(fieldCodes);

    if (rule.inputType === 'text' || rule.inputType === 'dropdown' || rule.inputType === 'autocompleter') {
      const rawUserValue = (rule.value ?? '') as string;

      if (rawUserValue === '') {
        const existsExpr = this.exists(singleField);
        return rule.comparison === 'equals' ? existsExpr : this.negate(existsExpr);
      }

      if (rule.regex) {
        const luceneRegex = rawUserValue.startsWith('/') && rawUserValue.endsWith('/') ? rawUserValue : `/${rawUserValue}/`;
        const regexExpr = `${singleField}:${luceneRegex}`;
        return rule.comparison === 'equals' ? regexExpr : `-(${regexExpr})`;
      }

      const definition = this.krTranslate.getDefinition(rule.key);
      const supportsWildcards = !!(definition as any)?.supportsWildcards;

      const isUserQuoted = this.isQuoted(rawUserValue);
      const userCore = this.stripOuterQuotes(rawUserValue);

      const containsWildcard = /[*?]/.test(userCore);

      if (!containsWildcard || isUserQuoted) {
        const mapped = definition ? this.mapDisplayToCodeIfPossible(rule, definition, userCore) : userCore;
        const termExpr = `${singleField}:${this.quote(mapped)}`;
        return rule.comparison === 'equals' ? termExpr : `-(${termExpr})`;
      }

      if (containsWildcard && supportsWildcards) {
        const safe = this.escapeSolrKeepWildcards(userCore);
        const mapped = definition ? this.mapDisplayToCodeIfPossible(rule, definition, safe) : safe;
        const expr = `${singleField}:${mapped}`;
        return rule.comparison === 'equals' ? expr : `-(${expr})`;
      } else {
        const mappedCore = definition ? this.mapDisplayToCodeIfPossible(rule, definition, userCore) : userCore;
        const regex = this.wildcardToRegex(mappedCore);
        const expr = `${singleField}:${regex}`;
        return rule.comparison === 'equals' ? expr : `-(${expr})`;
      }
    }


    if (rule.inputType === 'toggle') {
      let boolVal: boolean | null = null;
      if (typeof rule.value === 'boolean') boolVal = rule.value;
      else if (typeof rule.value === 'string') boolVal = (rule.value === 'true');

      if (boolVal === null) {
        const expr = this.exists(singleField);
        return rule.comparison === 'equals' ? expr : this.negate(expr);
      }
      const term = `${singleField}:${boolVal ? 'true' : 'false'}`;
      return rule.comparison === 'equals' ? term : `-${term}`;
    }

    if (rule.inputType === 'number') {
      const numberValue = this.toNumber(rule.value);
      if (numberValue == null) return null;

      if (!startEnd) {
        const term = `${singleField}:${numberValue}`;
        return rule.comparison === 'equals' ? term : `-${term}`;
      }
      const positive = `(${startEnd.start}:[* TO ${numberValue}] AND ${startEnd.end}:[${numberValue} TO *])`;
      return rule.comparison === 'equals' ? positive : this.negate(positive);
    }

    if (rule.inputType === 'date') {
      const raw = `${rule.value ?? ''}`.trim();
      if (!raw) return null;

      if (!startEnd) {
        const expr = this.numericOrDateRangeExpr(singleField, this.toDayStartZ(raw), this.toDayEndZ(raw));
        if (!expr) return null;
        return rule.comparison === 'equals' ? expr : this.negate(expr);
      }
      const positive = `(${startEnd.start}:[* TO ${this.toDayEndZ(raw)}] AND ${startEnd.end}:[${this.toDayStartZ(raw)} TO *])`;
      return rule.comparison === 'equals' ? positive : this.negate(positive);
    }

    if (rule.inputType === 'range:number') {
      const from = this.toNumber(rule.value?.from);
      const to = this.toNumber(rule.value?.to);

      if (!startEnd) {
        const expr = this.numericOrDateRangeExpr(singleField, from, to);
        if (!expr) return null;
        return rule.comparison === 'equals' ? expr : this.negate(expr);
      }
      if (from == null && to == null) return null;

      const condA = (to != null) ? `${startEnd.start}:[* TO ${to}]` : null;
      const condB = (from != null) ? `${startEnd.end}:[${from} TO *]` : null;
      const parts = [condA, condB].filter(Boolean) as string[];
      const positive = parts.length === 1 ? parts[0]! : `(${parts.join(' AND ')})`;
      return rule.comparison === 'equals' ? positive : this.negate(positive);
    }

    if (rule.inputType === 'range:date') {
      const fromRaw: string = (rule.value?.from || '').trim();
      const toRaw: string = (rule.value?.to || '').trim();
      const fromZ = fromRaw ? this.toDayStartZ(fromRaw) : null;
      const toZ = toRaw ? this.toDayEndZ(toRaw) : null;

      if (!startEnd) {
        const expr = this.numericOrDateRangeExpr(singleField, fromZ, toZ);
        if (!expr) return null;
        return rule.comparison === 'equals' ? expr : this.negate(expr);
      }
      if (!fromZ && !toZ) return null;

      const condA = toZ ? `${startEnd.start}:[* TO ${toZ}]` : null;
      const condB = fromZ ? `${startEnd.end}:[${fromZ} TO *]` : null;
      const parts = [condA, condB].filter(Boolean) as string[];
      const positive = parts.length === 1 ? parts[0]! : `(${parts.join(' AND ')})`;
      return rule.comparison === 'equals' ? positive : this.negate(positive);
    }

    const raw = String(rule.value ?? '');
    if (raw === '') {
      const expr = this.exists(singleField);
      return rule.comparison === 'equals' ? expr : this.negate(expr);
    }

    const term = `${singleField}:${this.quote(raw)}`;
    return rule.comparison === 'equals' ? term : `-${term}`;
  }

  // ======== zpracování skupin ========
  private buildFilterForGroup(group: KrameriusGroup): string | null {
    const parts = group.rules.map(r => this.buildFilterForRule(r)).filter(Boolean) as string[];

    if (!parts.length) return null;
    if (parts.length === 1) return parts[0]!;
    const joiner = ` ${group.operator ?? 'AND'} `;
    return `(${parts.join(joiner)})`;
  }

  // ======== hlavní skládání ========
  private buildSolrFilterStrings(query: KrameriusQuery): string[] {
    const groupFilters = query.groups.map(g => this.buildFilterForGroup(g)).filter(Boolean) as string[];
    if (!groupFilters.length) return [];
    if (groupFilters.length === 1) return [groupFilters[0]!];
    const joiner = ` ${query.operator ?? 'AND'} `;
    return [`(${groupFilters.join(joiner)})`];
  }

  private pruneDisabled(q: KrameriusQuery): KrameriusQuery {
    const groups = (q.groups || [])
      .map(g => ({
        ...g,
        rules: (g.rules || []).filter(r => !r.disabled)
      }))
      .filter(g => g.rules.length > 0);

    return {
      ...q,
      groups,
      operator: groups.length > 1 ? q.operator : undefined
    };
  }

  resetResults() {
    this.recordsTableColumns = [...this.DEFAULT_TABLE_COLUMNS];
    this.query.tableFields = [...this.recordsTableColumns];
    this.persistColumns();
    this.recordsLibrary.aggError = false;

    this.selectedLibrariesData.forEach(lib => {
      lib.loadingAggs = false;
      lib.aggError = false;
      lib.pageCount = 0;
      lib.aggregations = {};
    });

    this.rowsFacetValues = [];
    this.colsFacetValues = [];
    this.doubleAggsData = {};

    this.solrDataForTable = [];
    this.tableRecordsError = null;
    this.solrResults = [];
    this.resultsCount = 0;
    this.tableRecordsLoading = false;

    this.sortOrder = undefined;
    this.itemsPerPage = 50;

    this.page = 1;
  }


  searchQuery(): void {
    this.searchedQuery = JSON.parse(JSON.stringify(this.query));

    this.queryForSaving = JSON.parse(JSON.stringify(this.query));

    const label = this.historyLabelNow();
    this.saveQueryService.saveQuery(label, 'kramerius-history', this.queryForSaving).pipe(
      catchError(() => of(null))
    ).subscribe();


    this.recordsTableColumns = this.query.tableFields;

    const activeQuery = this.pruneDisabled(this.query);
    const fqs = this.buildSolrFilterStrings(activeQuery);

    const rowsFacet = this.getFacetField(this.query.rows);
    const colsFacet = this.getFacetField(this.query.columns);

    this.rowsFacetValues = [];
    this.colsFacetValues = [];

    this.libsInColumns = this.query.columns === this.krameriusIndexesName;

    console.log(this.query);


    /* 3. Scénář  A  – více knihoven (rows = Indexy krameriů) */
    if (!this.query.libraryCode) {
      this.setVisibleView('aggs-multi');
      this.colsFacetName = colsFacet;
      this.rowsFacetName = rowsFacet;

      this.selectedLibrariesData.forEach(lib => {
        lib.loadingAggs = true;
        lib.aggError = false;
        lib.pageCount = 0;
        lib.aggregations = {};

        this.apiKramerius
          .searchLibraryAgg(lib.url,
            fqs,
            this.libsInColumns ? rowsFacet : colsFacet)
          .subscribe({
            next: res => {
              lib.pageCount = res.total;
              lib.aggregations = res.aggs;
              lib.loadingAggs = false;
              if (this.libsInColumns) {
                this.pushRowsKeys(res.aggs[this.rowsFacetName]);
              } else {
                this.pushColumnKeys(res.aggs[this.colsFacetName]);
              }
              this.checkIfAllLibrariesDataLoaded();
            },
            error: (err) => {
              console.error(
                `Chyba při načítání agregací pro knihovnu ${lib.code}`,
                err
              );
              lib.aggError = true;
              lib.pageCount = 0;
              lib.aggregations = {};
              lib.loadingAggs = false;

              this.checkIfAllLibrariesDataLoaded();
            }
          });
      });
      return;
    }

    /* 4. Scénář B – dvoj-agregace nad jedním indexem ---------------- */
    if (this.query.rows !== '' || this.query.columns !== '') {
      this.setVisibleView('aggs-double');
      this.doubleAggsLibrary = this.allLoadedLibraries.find(l => l.code === this.query.libraryCode)!;
      this.tableDoubleAggsLoading = true;
      this.tableDoubleAggsError = null;
      this.tableDoubleAggsNoResults = false;

      const rowsFacet = this.getFacetField(this.query.rows);
      const colsFacet = this.getFacetField(this.query.columns);

      this.apiKramerius
        .searchDoubleAgg(this.doubleAggsLibrary.url, fqs, rowsFacet, colsFacet)
        .subscribe({
          next: res => {
            if (rowsFacet && colsFacet) {
              // 2D
              this.doubleAggsData = res;
              this.rowsFacetName = rowsFacet;
              this.rowsFacetValues = Object.keys(res);
              this.colsFacetName = colsFacet;
              this.colsFacetValues = Array.from(
                new Set(Object.values(res).flatMap((r: any) => Object.keys(r)))
              ).sort((a, b) => a.localeCompare(b, 'cs'));
            } else if (rowsFacet && !colsFacet) {
              // 1D přes řádky → sloupec = Celkem
              this.doubleAggsData = res;
              this.rowsFacetName = rowsFacet;
              this.rowsFacetValues = Object.keys(res).sort((a, b) => a.localeCompare(b, 'cs'));
              this.colsFacetName = '';
              this.colsFacetValues = [this.TOTAL_KEY];
            } else if (!rowsFacet && colsFacet) {
              // 1D přes sloupce → řádek = Celkem
              this.doubleAggsData = res;
              this.rowsFacetName = '';
              this.rowsFacetValues = [this.TOTAL_KEY];
              this.colsFacetName = colsFacet;
              this.colsFacetValues = Object.keys(res[this.TOTAL_KEY] || {}).sort((a, b) => a.localeCompare(b, 'cs'));
            }

            if (rowsFacet && colsFacet) {
              this.tableDoubleAggsNoResults =
                (this.rowsFacetValues?.length ?? 0) === 0 ||
                (this.colsFacetValues?.length ?? 0) === 0;

            } else if (rowsFacet && !colsFacet) {
              this.tableDoubleAggsNoResults =
                (this.rowsFacetValues?.length ?? 0) === 0;

            } else if (!rowsFacet && colsFacet) {
              const totalRow = res?.[this.TOTAL_KEY] ?? {};
              this.tableDoubleAggsNoResults =
                Object.keys(totalRow).length === 0;

            } else {
              this.tableDoubleAggsNoResults = true;
            }
            this.tableDoubleAggsLoading = false;
          },
          error: (err) => {
            console.error('Chyba při načítání dvoj-agregací', err);
            this.tableDoubleAggsLoading = false;
            this.doubleAggsData = {};
            this.rowsFacetValues = [];
            this.colsFacetValues = [];
            this.tableDoubleAggsNoResults = false;
            this.tableDoubleAggsError = this.buildTableErrorMessage(err);
          }
        });

      return;
    }

    /* 5. Scénář  C  – jediný index, bez rows/sloupců → zobrazit záznamy */
    this.setVisibleView('records');
    this.recordsLibrary = this.allLoadedLibraries
      .find(l => l.code === this.query.libraryCode)!;
    this.page = 1;
    this.sortOrder = undefined;
    this.recordsTableSortingColumn = '';

    this.startSearchTableRecords();
  }

  startSearchTableRecords() {
    this.tableRecordsLoading = true;

    const fqs = this.buildSolrFilterStrings(this.query);

    const extra: string[] = [];

    if (this.doubleAggRowFilter) {
      const r = this.doubleAggRowFilter;
      extra.push(`${r.filterName}:"${r.filterValue}"`);
    }

    if (this.doubleAggColFilter) {
      const c = this.doubleAggColFilter;
      extra.push(`${c.filterName}:"${c.filterValue}"`);
    }

    if (extra.length === 1) {
      fqs.push(extra[0]);
    } else if (extra.length === 2) {
      fqs.push(`(${extra[0]} AND ${extra[1]})`);
    }

    if (this.diagnosticsRawFq && this.diagnosticsRawFq.trim() !== '') {
      fqs.push(this.diagnosticsRawFq);
    }

    this.apiKramerius.searchResults(this.recordsLibrary?.url,
      fqs,
      this.recordsTableSortingColumn,
      this.sortOrder,
      this.itemsPerPage,
      this.page - 1).subscribe({
        next: (response: any) => {
          this.solrDataForTable = response.docs.map((doc: any) => {
            const url = this.getPublicItemUrl(doc['pid'], this.recordsLibrary);

            return {
              pid: doc.pid,
              rootTitle: doc['root.title'],
              titleSearch: doc['title.search'],
              dateStr: doc['date.str'],
              model: doc.model,
              url,
              rootPid: doc['root.pid'],
              doc
            };
          });

          this.tableRecordsError = null;
          this.solrResults = response.docs;
          this.resultsCount = response.numFound;
          this.tableRecordsLoading = false;
        },
        error: (err) => {
          console.error('Chyba při načítání výsledků ', err);
          this.tableRecordsError = this.buildTableErrorMessage(err);
          this.solrResults = [];
          this.solrDataForTable = [];
          this.resultsCount = 0;
          this.tableRecordsLoading = false;
        }
      });
  }

  deepCopyQuery(query: KrameriusQuery): KrameriusQuery {
    const cloneValue = (v: any) => {
      if (typeof structuredClone === 'function') return structuredClone(v);
      try { return JSON.parse(JSON.stringify(v)); } catch { return v; }
    };

    return new KrameriusQuery(
      query.id,
      query.created,
      query.lastModified,
      query.label,
      query.groups.map(g => new KrameriusGroup(
        g.id,
        g.rules.map(r => new KrameriusRule(
          r.id,
          r.key,
          r.inputType,
          r.isRange,
          cloneValue(r.value),
          r.input,
          r.comparison,
          r.regex,
          r.disabled,
          r.showTranslatedKey,
          r.showTranslatedValue,
          r.userSelected
        )),
        g.operator
      )),
      query.operator,
      query.libraryCode,
      query.rows,
      [...(query.librariesCodes ?? [])],
      query.columns,
      [...(query.tableFields ?? [])],
      false,
      query.showTranslatedColumns,
      query.showTranslatedRows
    );
  }


  checkIfAllLibrariesDataLoaded() {
    this.aggLibraryLoadedSubject.next();

    const allLoaded = this.selectedLibrariesData.every((library) => !library.loadingAggs);

    if (allLoaded) {
      this.allLibrariesDataLoadedSubject.next();
    }
  }

  onChangeRows(value: any, search: boolean = false) {
    this.query.modifiedAfterSearch = true;
    this.query.rows = value.code;
    this.query.showTranslatedRows = value.translate;

    if (this.query.columns === this.krameriusIndexesName && this.query.rows === this.krameriusIndexesName) {
      this.query.columns = '';
    }

    if (this.query.rows !== this.krameriusIndexesName && this.query.libraryCode === '') {
      this.query.columns = this.krameriusIndexesName;
    }

    if (search) {
      this.searchQuery();
    }
  }

  onClearRows(search: boolean = false) {
    this.query.modifiedAfterSearch = true;
    this.query.rows = '';
    this.query.showTranslatedRows = false;


    if (this.query.columns !== this.krameriusIndexesName && this.query.libraryCode === '') {
      this.query.columns = this.krameriusIndexesName;
    }

    if (search) {
      this.searchQuery();
    }
  }

  onChangeCols(value: any, search: boolean = false) {
    this.query.modifiedAfterSearch = true;
    this.query.columns = value.code;
    this.query.showTranslatedColumns = value.translate;

    if (this.query.columns === this.krameriusIndexesName && this.query.rows === this.krameriusIndexesName) {
      this.query.rows = '';
    }

    if (this.query.columns !== this.krameriusIndexesName && this.query.libraryCode === '') {
      this.query.rows = this.krameriusIndexesName;
    }

    if (search) {
      this.searchQuery();
    }
  }


  onClearCols(search: boolean = false) {
    this.query.modifiedAfterSearch = true;
    this.query.columns = '';
    this.query.showTranslatedColumns = false;

    if (this.query.rows !== this.krameriusIndexesName && this.query.libraryCode === '') {
      this.query.rows = this.krameriusIndexesName;
    }

    if (search) {
      this.searchQuery();
    }
  }

  onChangeIndex(
    ev: { code: string; translate: boolean } | string,
    search: boolean = false
  ) {
    const chosenCode =
      typeof ev === 'string'
        ? ev
        : (ev.code || '');

    if (!chosenCode) return;

    if (this.visibleView === 'records') {
      this.recordsLibrary = this.allLoadedLibraries.find(l => l.code === chosenCode)!;

      if (this.previousView === 'search') {
        this.searchedQuery.libraryCode = this.recordsLibrary.code;
      }

      this.page = 1;
      this.startSearchTableRecords();
      return;
    }

    this.query.modifiedAfterSearch = true;
    this.query.libraryCode = chosenCode;

    // persist jen když je to reálný výběr (ne ruční Enter)
    if (typeof ev !== 'string' && ev.code) {
      LocalStorage.setStringProperty(this.SELECTED_LIBRARY_CODE_LS_KEY, ev.code);
      LocalStorage.setStringProperty(this.LAST_PICK_MODE_LS_KEY, 'single');
    }

    if (this.query.rows === this.krameriusIndexesName) {
      this.query.rows = '';
    }
    if (this.query.columns === this.krameriusIndexesName) {
      this.query.columns = '';
    }

    if (search) {
      this.searchQuery();
    }
  }



  onClearIndex(search: boolean = false) {
    this.query.modifiedAfterSearch = true;

    this.query.libraryCode = '';

    LocalStorage.setStringProperty(this.LAST_PICK_MODE_LS_KEY, 'multi');

    this.query.rows = this.krameriusIndexesName;

    const selectedLibraryCodes = LocalStorage.getStringProperty('selectedLibraryCodes');
    if (selectedLibraryCodes) {
      const codes = selectedLibraryCodes.split(',').filter(Boolean);
      this.applyLibrariesCodes(codes);
    } else {
      this.applyLibrariesCodes(this.allLoadedLibraries.map(l => l.code));
    }

    if (search) {
      this.searchQuery();
    }
  }



  onChangeColsFilter(value: any, search = false) {
    if (this.doubleAggColFilter) {
      this.doubleAggColFilter.filterValue = value;
    }

    this.startSearchTableRecords();
  }

  onChangeRowsFilter(value: any, search = false) {
    if (this.doubleAggRowFilter) {
      this.doubleAggRowFilter.filterValue = value;
    }

    this.startSearchTableRecords();

  }

  changeColumns(filterName: string): void {
    if (filterName !== this.colsFacetName) {
      this.colsFacetName = filterName;
      this.colsFacetValues = [];
    }
    this.searchQuery();
  }

  changeRows(filterName: string): void {
    if (filterName !== this.rowsFacetName) {
      this.rowsFacetName = filterName;
      this.rowsFacetValues = [];
    }
    this.searchQuery();
  }

  private pushColumnKeys(src: Record<string, number> | undefined): void {
    if (!src) { return; }
    Object.keys(src).forEach(k => {
      if (!this.colsFacetValues.includes(k)) {
        this.colsFacetValues.push(k);
      }
    });
    this.colsFacetValues.sort((a, b) => a.localeCompare(b, 'cs'));
  }

  private pushRowsKeys(src: Record<string, number> | undefined): void {
    if (!src) { return; }
    Object.keys(src).forEach(k => {
      if (!this.rowsFacetValues.includes(k)) {
        this.rowsFacetValues.push(k);
      }
    });
    this.rowsFacetValues.sort((a, b) => a.localeCompare(b, 'cs'));
  }


  private getFacetField(title: string | undefined): string {
    if (!title || title === this.krameriusIndexesName) { return ''; }

    const def = this.krTranslate.getDefinition(title);
    if (!def) { return title; }

    let field = def.code || title;

    if (field.includes(', ')) {
      const parts = field.split(/,\s*/);
      const facet = parts.find(p => p.includes('.facet'));
      field = facet ?? parts[0];
    }
    return field;
  }


  private buildPublicItemUrl(lib: KrameriusLibrary, pid: string): string {
    const fallback = `https://dk.kramerius.org/${lib.code}/uuid/${pid}`;

    const rawBase = lib.clientUrl || lib.url || '';
    if (!rawBase) return fallback;

    const base = rawBase.replace(/\/+$/, '');

    return `${base}/uuid/${pid}`;
  }

  public getPublicItemUrl(pid: string, lib?: KrameriusLibrary): string {
    const L = lib || this.recordsLibrary;
    if (!L) return '';
    return this.buildPublicItemUrl(L, pid);
  }

  private buildTableErrorMessage(error: any): string {
    if (!error) {
      return 'Nastala neznámá chyba při načítání záznamů.';
    }

    const status = error.status;
    const msg = (error.error?.message || error.message || '').toString();

    switch (status) {
      case 0:
        return 'Server není dostupný (síťová chyba nebo CORS).';
      case 400:
        return 'Server odmítl dotaz jako neplatný (400).';
      case 403:
        return 'Nemáte oprávnění k zobrazení těchto dat (403).';
      case 404:
        return 'Služba nebyla nalezena (404).';
      case 500:
        return 'Na serveru došlo k interní chybě (500).';
      default:
        return `Server vrátil chybu${status ? ' ' + status : ''}${msg ? ` – ${msg}` : '.'}`;
    }
  }


  searchTableRecordsFrom(): number {
    return (this.page - 1) * this.itemsPerPage;
  }

  getRecordMetadata(pid: string, type: string, baseUrl: string): Observable<any> {
    if (type === 'image') {
      const imageUrl = `${baseUrl}/search/api/client/v7.0/items/${pid}/image`;

      return this.http.get(imageUrl, { responseType: 'blob' }).pipe(
        map(blob => {
          const objectUrl = URL.createObjectURL(blob);
          return objectUrl;
        }),
        catchError((error) => {
          return throwError(() => error);
        })
      );
    }

    const responseTypeMap: any = {
      data: 'json',
      mods: 'text',
      solr: 'json',
      ocr: 'text',
      alto: 'text',
      info: 'json',
      potomci: 'json',
    };

    const url = this.getViewUrl(type, pid);
    const responseType = responseTypeMap[type];
    if (!responseType || !url) {
      return of(null);
    }

    return this.http.get(url, { responseType: responseType }).pipe(
      map((response: any) => {
        let responseModified: any;
        if (type === 'potomci') {
          this.solrFamilyResults = response.response.docs;
          responseModified = response.response.docs.map((doc: any) => {
            const url = this.getPublicItemUrl(doc['pid']);

            return {
              pid: doc.pid,
              rootTitle: doc['root.title'],
              titleSearch: doc['title.search'],
              dateStr: doc['date.str'],
              model: doc.model,
              url
            };
          });

        }
        else {
          responseModified = response;
          if (type === 'solr' || type === 'data') {
            responseModified = response.response.docs;
          }
        }
        return responseModified;
      }),
      catchError((error) => {
        return throwError(() => error);
      })
    );
  }

  getViewUrl(type: string, pid: string): string {
    const baseUrl = this.recordsLibrary.url;

    const urlMap: any = {
      data: `${baseUrl}/search/api/client/v7.0/search?q=pid:"${pid}"`,
      image: `${baseUrl}/search/api/client/v7.0/items/${pid}/image`,
      mods: `${baseUrl}/search/api/client/v7.0/items/${pid}/metadata/mods`,
      solr: `${baseUrl}/search/api/client/v7.0/search?q=pid:"${pid}"`,
      ocr: `${baseUrl}/search/api/client/v7.0/items/${pid}/ocr/text`,
      alto: `${baseUrl}/search/api/client/v7.0/items/${pid}/ocr/alto`,
      info: `${baseUrl}/search/api/client/v7.0/items/${pid}/info`,
      potomci: `${baseUrl}/search/api/client/v7.0/search?q=own_parent.pid:"${pid}"&rows=500`
    };
    return urlMap[type];
  }

  getRecordByPid(pid: string): Observable<any> {
    if (!this.recordsLibrary || !this.recordsLibrary.url) {
      console.error('Library URL není definováno');
      return of({ docs: [] });
    }

    const libraryUrl = this.recordsLibrary.url;

    const params = new HttpParams()
      .set('q', '*:*')
      .set('rows', '2')
      .set('fq', `pid:"${pid}"`);

    return this.http.get<any>(`${libraryUrl}/search/api/client/v7.0/search`, { params }).pipe(
      map((response) => response.response),
      catchError((error) => {
        console.error(`Chyba při získávání výsledků pro PID ${pid}:`, error);
        return of({ docs: [] });
      })
    );
  }


  onPageChanged(pageNumber: number) {
    this.page = pageNumber;
    return this.startSearchTableRecords();
  }

  getResults(): any[] {
    return this.solrDataForTable;
  }

  findResultIndex(pid: string) {
    return this.solrResults.findIndex((result: any) => result.pid === pid);
  }

  setResults(results: any[]): void {
    this.solrDataForTable = results;
    this.currentRecordIndex = 0;
    this.currentSolrRecord = this.solrResults[this.currentRecordIndex];
  }

  changeCurrentRecordByIndex(index: number): void {
    if (index >= 0 && index < this.solrDataForTable.length) {
      this.currentRecordIndex = index;
      this.currentSolrRecord = this.solrResults[this.currentRecordIndex];
      this.currentRecordPid = this.currentSolrRecord.pid;
    }
  }

  getAutocompleteResults(
    searchTerm: string,
    library: KrameriusLibrary,
    ruleDef: RuleDefinition
  ): Observable<string[]> {

    /* ---------- 1) vyber pole ------------------------------------------------ */
    const field = (() => {
      const raw = (ruleDef.code || '').trim();
      if (!raw) return '';

      const parts = raw.split(/,\s*/).map(p => p.trim()).filter(Boolean);
      const facetPart = parts.find(p => p.includes('facet'));
      return facetPart ?? parts[0];
    })();

    if (!field) return of([]);

    const baseUrl = library.url;
    const isFacetField = field.includes('facet');

    /* ---------- 2) FACET ----------------------- */
    if (isFacetField) {
      const params = new HttpParams()
        .set('q', '*:*')
        .set('rows', '0')
        .set('facet', 'true')
        .set('facet.field', field)
        .set('facet.contains', searchTerm)
        .set('facet.contains.ignoreCase', 'true')
        .set('facet.mincount', '1')
        .set('facet.limit', '20')
        .set('facet.sort', 'count')
        .set('fq', '(model:monograph OR model:periodical OR (model:collection AND collection.is_standalone:true) OR model:graphic OR model:map OR model:sheetmusic OR model:soundrecording OR model:archive OR model:manuscript OR model:convolute OR model:monographunit)');

      return this.http.get<any>(`${baseUrl}/search/api/client/v7.0/search`, { params }).pipe(
        map(res => {
          const raw = res.facet_counts?.facet_fields?.[field] ?? [];
          const values: string[] = [];
          for (let i = 0; i < raw.length; i += 2) values.push(raw[i]);
          return values;
        }),
        catchError(() => of([]))
      );
    }

    /* ---------- 3) NON-FACET -------- */
    const termsParams = new HttpParams()
      .set('terms', 'true')
      .set('terms.fl', field)
      .set('terms.limit', '20')
      .set('terms.sort', 'count')
      .set('terms.prefix', searchTerm);

    const terms$ = this.http.get<any>(`${baseUrl}/search/api/client/v7.0/search`, { params: termsParams }).pipe(
      map(res => {
        const raw = res.terms?.[field] ?? [];
        const values: string[] = [];
        for (let i = 0; i < raw.length; i += 2) values.push(raw[i]);
        return values;
      })
    );

    /* ---------- 4) Fallback: grouping s prefixovým filtrem ------------------- */
    const escape = (s: string) => s.replace(/([+\-!(){}\[\]^"~*?:\\/])/g, '\\$1');
    const groupParams = new HttpParams()
      .set('q', '*:*')
      .set('rows', '0')
      .set('fq', `${field}:${escape(searchTerm)}*`)
      .set('group', 'true')
      .set('group.field', field)
      .set('group.limit', '0')
      .set('group.ngroups', 'true');

    const group$ = this.http.get<any>(`${baseUrl}/search/api/client/v7.0/search`, { params: groupParams }).pipe(
      map(res => {
        const g = res.grouped?.[field]?.groups ?? [];
        const values = g.map((x: any) => x.groupValue).filter((v: any) => typeof v === 'string');
        return values.slice(0, 20);
      }),
      catchError(() => of([]))
    );

    return terms$.pipe(
      catchError(() => of([])),
      switchMap((vals: string[]) => vals.length ? of(vals) : group$)
    );
  }


  onShowLibrariesDialog() {
    LocalStorage.setStringProperty(this.LAST_PICK_MODE_LS_KEY, 'multi');
    this.libraryDialogOpenSubject.next();
  }


  escapeSolrQuery(value: string): string {
    const v = (value ?? '').toString();
    if (v === '') return '""';
    return v;
  }

  addTableColumn(fieldCode: string) {
    const code = (fieldCode || '').trim();
    if (!code) return;

    if (!this.recordsTableColumns.includes(code)) {
      this.recordsTableColumns = [...this.recordsTableColumns, code];
      this.persistColumns();
      this.query.tableFields = [...this.recordsTableColumns];
      this.queryForSaving.tableFields = [...this.recordsTableColumns];
      this.page = 1;
      this.startSearchTableRecords();
    }
  }

  removeTableColumn(fieldCode: string) {
    const code = (fieldCode || '').trim();
    if (!code) return;

    const next = this.recordsTableColumns.filter(c => c !== code);
    if (next.length !== this.recordsTableColumns.length) {
      this.recordsTableColumns = next;
      this.persistColumns();
      this.query.tableFields = [...this.recordsTableColumns];
      this.page = 1;
      this.startSearchTableRecords();
    }
  }

  moveTableColumn(fromIndex: number, toIndex: number, refresh = true) {
    const arr = [...this.recordsTableColumns];
    if (fromIndex === toIndex) return;

    const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
    const from = clamp(fromIndex, 0, arr.length - 1);
    const to = clamp(toIndex, 0, arr.length - 1);

    const [item] = arr.splice(from, 1);
    arr.splice(to, 0, item);

    this.recordsTableColumns = arr;
    this.persistColumns();
    this.query.tableFields = [...this.recordsTableColumns];
    if (refresh) {
      this.page = 1;
      this.startSearchTableRecords();
    }
  }

  moveColumnLeft(code: string) {
    const idx = this.recordsTableColumns.indexOf(code);
    if (idx > 0) this.moveTableColumn(idx, idx - 1);
  }
  moveColumnRight(code: string) {
    const idx = this.recordsTableColumns.indexOf(code);
    if (idx !== -1 && idx < this.recordsTableColumns.length - 1) this.moveTableColumn(idx, idx + 1);
  }

  private loadColumnsFromStorageOrDefault(): string[] {
    try {
      const raw = LocalStorage.getStringProperty(this.COLUMNS_LS_KEY);
      if (!raw) return [...this.DEFAULT_TABLE_COLUMNS];

      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const uniq = Array.from(new Set(parsed.filter(x => typeof x === 'string' && x.trim() !== '').map(x => x.trim())));
        return uniq.length ? uniq : [...this.DEFAULT_TABLE_COLUMNS];
      }
    } catch { }
    return [...this.DEFAULT_TABLE_COLUMNS];
  }

  private persistColumns() {
    try {
      LocalStorage.setStringProperty(this.COLUMNS_LS_KEY, JSON.stringify(this.recordsTableColumns));
    } catch { }
  }

  getCell(row: any, field: string): any {
    if (field === 'pid') return row.pid ?? '';
    if (field === 'root.title') return row.rootTitle ?? '';
    if (field === 'title.search') return row.titleSearch ?? '';
    if (field === 'date.str') return row.dateStr ?? '';
    if (field === 'model') return row.model ?? '';
    if (field === 'url') return row.url ?? '';

    const v = row?.doc?.[field];
    if (Array.isArray(v)) return v.join('; ');
    return v ?? '';
  }

  onViewChange(viewswitch: 'grid' | 'table') {
    if (viewswitch === 'grid') {
      LocalStorage.setBoolProperty('showGridView', false);
      this.showGridView = false;
    } else {
      LocalStorage.setBoolProperty('showGridView', true);
      this.showGridView = true;
    }
  }

  setFamilyResult(pid: string) {
    const newResultIndex = this.solrFamilyResults.findIndex((result: any) => result.pid === pid);
    this.currentSolrRecord = this.solrFamilyResults[newResultIndex];
  }

  getCurrentResult(): any {
    return this.currentSolrRecord;
  }

  generateGroupUniqueId(): string {
    this.idGroupCounter++;
    return `kr-group-${this.idGroupCounter}`;
  }

  generateRuleUniqueId(): string {
    this.idRuleCounter++;
    return `kr-rule-${this.idRuleCounter}`;
  }

}
