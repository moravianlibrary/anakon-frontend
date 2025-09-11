import { EventEmitter, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, combineLatest, forkJoin, of, throwError } from 'rxjs';
import { catchError, map, switchMap, take, tap } from 'rxjs/operators';
import { ActiveFilter } from '../models/kramerius-active-filter.model';
import { KrameriusLibrary } from '../models/kramerius-library.model';
import { KrameriusGroup, KrameriusQuery, KrameriusRule, RuleDefinition } from '../models/kramerius-query.model';
import { ApiKrameriusService } from './api-kramerius.service';
import { LocalStorage } from '../utils/local-storage.service';
import { KrameriusTranslateService } from './kramerius-translate.service';
import { StructuredDropdownGroup, StructuredDropdownItem } from '../models/structured-dropdown-group.model';
import { ApiService } from './api.service';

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

  private savedQueriesSubject = new BehaviorSubject<KrameriusQuery[]>([]);
  savedQueries$ = this.savedQueriesSubject.asObservable();
  savedQuerySelected = new EventEmitter<any>();

  private queriesLoadedSubject = new BehaviorSubject<boolean>(false);
  public queriesLoaded$ = this.queriesLoadedSubject.asObservable();

  rowsFacetName: string = '';
  rowsFacetValues: string[] = [];
  colsFacetName: string = '';
  colsFacetValues: string[] = [];

  doubleAggsLibrary: KrameriusLibrary;
  recordsLibrary: KrameriusLibrary;

  doubleAggRowFilter: ActiveFilter | null = null;
  doubleAggColFilter: ActiveFilter | null = null;

  libsInColumns = false;
  multiAggData: Record<string, Record<string, number>> = {};

  allDialogLibrariesSelected: boolean = false;

  showSaveQueryDialog: boolean = false;

  recordsTableSortingColumn: string = '';
  sortOrder: 'asc' | 'desc' | undefined;
  tableRecordsLoading: boolean = false;
  tableDoubleAggsLoading: boolean = false;

  solrDataForTable: any[] = [];
  solrResults: any[] = [];
  solrFamilyResults: any[] = [];
  doubleAggsData: Record<string, Record<string, number>> = {};

  page: number = 1;
  itemsPerPage: number = 50;
  resultsCount: number = 0;

  currentRecordIndex: number = 0;
  currentSolrRecord: any = undefined;
  currentRecordPid: string = '';

  lastFormattedFilters: any[] = [];

  visibleView: 'search' | 'aggs-multi' | 'aggs-double' | 'records' = 'search';
  previousView: 'search' | 'aggs-multi' | 'aggs-double' = 'search';

  krameriusIndexesName: string = 'Kramerius';
  ruleKeyItems: StructuredDropdownGroup[] = [];
  ruleKeyAddColumnItems: StructuredDropdownGroup[] = [];
  ruleKeyAggItems: StructuredDropdownGroup[] = [];
  ruleKeyAggItemsWithoutKramerius: StructuredDropdownGroup[] = [];
  structuredLibraries: StructuredDropdownGroup[] = [];

  private valueOptionsCache = new Map<string, StructuredDropdownGroup[]>();


  public pendingLibrariesCodes: string[] | null = null;

  private readonly TOTAL_KEY = '__TOTAL__';
  private readonly TOTAL_LABEL = 'Celkem';

  private readonly COLUMNS_LS_KEY = 'kramerius.table.columns';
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
    tableFields: [],
    modifiedAfterSearch: false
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
    tableFields: [],
    modifiedAfterSearch: false
  };


  private idRuleCounter = 0;
  private idGroupCounter = 0;

  constructor(
    private http: HttpClient,
    public apiKramerius: ApiKrameriusService,
    private krTranslate: KrameriusTranslateService,
    public api: ApiService) { }


  loadAllLibraries(): Observable<any[]> {
    return this.apiKramerius.getLibrariesFromRegistr().pipe(
      map((libraries: any[]) =>
        libraries.filter(
          (library) =>
            library.version && library.version.split('.')[0] === this.versionToFilter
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

    this.librariesSelectionChangedSubject.next();

  }

  refreshSavedKrameriusQueries(): Observable<KrameriusQuery[]> {
    return this.api.getSavedQueries().pipe(
      map((all: any[]) => all.filter(q => String(q.type ?? '').trim().toLowerCase() === 'kramerius')),
      map(KrameriusQuery.fromJsonArray),
      tap(list => {
        this.savedQueriesSubject.next(list);
        this.queriesLoadedSubject.next(true);
      })
    );
  }

  getSavedKrameriusQueries(): Observable<KrameriusQuery[]> {
    return this.refreshSavedKrameriusQueries();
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
    if ((this.query.librariesCodes?.length ?? 0) > 0) return;

    const selectedLibraryCodes = LocalStorage.getStringProperty('selectedLibraryCodes');
    if (selectedLibraryCodes) {
      const codes = selectedLibraryCodes.split(',').filter(Boolean);
      this.applyLibrariesCodes(codes);
    } else {
      this.applyLibrariesCodes(this.allLoadedLibraries.map(l => l.code));
    }
  }

  private stripTypePrefix(rawLabel: string | undefined): { type: string; label: string } {
    const label = rawLabel ?? '';
    const idx = label.indexOf('::');
    return {
      type: idx !== -1 ? label.substring(0, idx) : '',
      label: idx !== -1 ? label.substring(idx + 2) : label
    };
  }


  /** Vezme 1D výsledek a udělá z něj 2D mapu podle orientace. */
  private normalizeSingleAxisTo2D(
    input: any,
    orient: 'rows' | 'cols'
  ): Record<string, Record<string, number>> {
    const out: Record<string, Record<string, number>> = {};

    if (input && typeof input === 'object') {
      // Objekt klíč -> číslo
      const keys = Object.keys(input);
      if (keys.length && typeof (input[keys[0]]) === 'number') {
        for (const k of keys) {
          if (orient === 'rows') out[k] = { [this.TOTAL_KEY]: Number(input[k] ?? 0) };
          else out[this.TOTAL_KEY] = { ...(out[this.TOTAL_KEY] || {}), [k]: Number(input[k] ?? 0) };
        }
        return out;
      }

      // Pole {value,count}
      if (Array.isArray(input)) {
        for (const it of input) {
          const v = (it?.value ?? '').toString();
          const c = Number(it?.count ?? 0);
          if (!v) continue;
          if (orient === 'rows') out[v] = { [this.TOTAL_KEY]: c };
          else out[this.TOTAL_KEY] = { ...(out[this.TOTAL_KEY] || {}), [v]: c };
        }
        return out;
      }

      // Už je to 2D (klíč -> objekt)
      const first = input[keys[0]];
      if (first && typeof first === 'object' && !Array.isArray(first)) {
        return input as Record<string, Record<string, number>>;
      }
    }

    return out; // fallback – prázdné
  }


  /** Doplní UI metadata k pravidlům: inputType, userSelected, isRange a valueOptions. */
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
      // už je to {from,to}?
      if (raw && typeof raw === 'object' && ('from' in raw || 'to' in raw)) {
        return kind === 'number'
          ? { from: toNum(raw.from), to: toNum(raw.to) }
          : { from: raw.from ?? null, to: raw.to ?? null };
      }
      // pole [from,to]
      if (Array.isArray(raw)) {
        const [a, b] = raw;
        return kind === 'number'
          ? { from: toNum(a), to: toNum(b) }
          : { from: a ?? null, to: b ?? null };
      }
      // prázdno
      if (raw === null || raw === undefined || raw === '') {
        return { from: null, to: null };
      }
      // primitivum → přesný den/číslo (from = to)
      return kind === 'number'
        ? { from: toNum(raw), to: toNum(raw) }
        : { from: String(raw), to: String(raw) };
    };

    for (const g of q.groups ?? []) {
      for (const r of g.rules ?? []) {
        if (!r?.key) continue;

        const def = this.krTranslate.getDefinition(r.key);
        if (!def) continue;

        // --- 1) Odvoď cílový inputType a isRange ------------------------------
        let inputType = def.inputType || r.inputType;
        const code = (def.code ?? '').toString();
        const title = (def.title ?? '').toString();

        // heuristika pro "range" (kromě explicitního def.isRange):
        const looksRangeByCode = /\b(start|min|end|max)\b/i.test(code) || code.includes(',');
        const looksRangeByTitle = /\(\s*OD\s*-\s*DO\s*\)/i.test(title);

        const defIsRange = !!def.isRange || looksRangeByCode || looksRangeByTitle;

        // zachovej již uložený range:* pokud byl
        if (r.inputType === 'range:number' || r.inputType === 'range:date') {
          inputType = r.inputType;
        } else {
          if (inputType === 'number' && defIsRange) inputType = 'range:number';
          if (inputType === 'date' && defIsRange) inputType = 'range:date';
        }

        r.inputType = inputType as any;
        r.isRange = (inputType?.startsWith('range:') ?? false) || !!def.isRange;
        r.userSelected = r.userSelected ?? true;

        // --- 2) Comparison default --------------------------------------------
        if (r.comparison !== 'equals' && r.comparison !== 'not-equals') {
          r.comparison = 'equals';
        }

        // --- 3) Normalizuj hodnotu podle typu ---------------------------------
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
            // nerange číslo
            const n = toNum(r.value);
            r.value = n ?? null;
            break;
          }
          case 'date': {
            // legacy {from,to} → zploštit na jeden den (vezmeme from nebo to)
            if (r.value && typeof r.value === 'object') {
              const v = (r.value.from ?? r.value.to ?? '').toString();
              r.value = v;
            } else {
              r.value = (r.value ?? '').toString();
            }
            break;
          }
          default: {
            // text/dropdown/autocompleter
            if (r.value === null || r.value === undefined) r.value = '';
            r.value = String(r.value);
          }
        }

        // --- 4) Statické dropdowny – hydrace options s cache -------------------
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
          r.valueOptions = undefined as any;
        }
      }
    }
  }



  /** Přidej/aktualizuj položku v seznamu uložených dotazů podle objektu vráceného z API. */
  addSavedQueryFromServer(raw: any): void {
    if (!raw) return;
    const { type, label } = this.stripTypePrefix(raw.label);
    if ((type || '').toLowerCase() !== 'kramerius') return; // ignoruj jiné typy

    // připrav objekt pro náš model (fromJson snese string i objekt v `query`)
    const normalized = {
      id: raw.id,
      created: raw.created,
      lastModified: raw.last_modified ?? raw.lastModified,
      label,
      query: raw.query
    };

    const item = KrameriusQuery.fromJson(normalized);
    const list = this.savedQueriesSubject.getValue();
    const idx = list.findIndex(q => q.id === item.id);

    const next = [...list];
    if (idx >= 0) next[idx] = item;      // update
    else next.unshift(item);             // insert navrch (řazení si stejně řešíš ve UI)

    this.savedQueriesSubject.next(next);
  }

  /** Lokální přejmenování (fallback, když PATCH nic nevrátí). */
  updateSavedQueryLabel(id: string, newLabel: string, lastModified?: string): void {
    const list = this.savedQueriesSubject.getValue();
    const idx = list.findIndex(q => q.id === id);
    if (idx === -1) return;

    const updated = this.deepCopyQuery(list[idx]);
    updated.label = newLabel;
    if (lastModified) updated.lastModified = lastModified;

    const next = [...list];
    next[idx] = updated;
    this.savedQueriesSubject.next(next);
  }

  /** Lokální odstranění po DELETE. */
  removeSavedQueryById(id: string): void {
    const next = this.savedQueriesSubject.getValue().filter(q => q.id !== id);
    this.savedQueriesSubject.next(next);
  }



  selectSavedQuery(queryId: any) {
    const selectedQuery = this.savedQueriesSubject.getValue().find(q => q.id === queryId);

    if (selectedQuery) {
      const deepCopiedQuery = this.deepCopyQuery(selectedQuery);
      this.processSelectedQuery(deepCopiedQuery);
    } else {
      alert('Dotaz nebyl nalezen.');
    }
  }

  setQueryFromTemplate(template: KrameriusQuery) {
    const copy = this.deepCopyQuery(template);
    this.processSelectedQuery(copy);
  }

  onShowSaveQueryDialog() {
    this.showSaveQueryDialog = true;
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




  /** Z veřejného KrameriusQuery udělá Solr‑ready variantu. */
  // private buildSolrFilterStrings(src: KrameriusQuery): string[] {

  //   const toFq = (r: KrameriusRule): string | null => {

  //     const def = this.krTranslate.getDefinition(r.key);
  //     if (!def) { return null; }

  //     let field = def.code || def.title;

  //     let value = r.value as string | number | boolean | null;

  //     if (typeof value === 'string' && value !== '') {
  //       const opt = def.staticOptions?.flatMap((g: any) => g.groupItems)
  //         .find((i: any) => i.groupItemTitle === value);

  //       if (opt?.groupItemCode) {
  //         value = opt.groupItemCode;
  //       } else if (def.code === 'languages.facet') {
  //         value = this.krTranslate.toLanguageCode(value);
  //       }
  //     }


  //     /* toggle bez hodnoty = existence / ne‑existence */
  //     if (def.inputType === 'toggle' && (value === null || value === '')) {
  //       const existsQ = `(${field}:*)`;
  //       return r.comparison === 'equals' ? existsQ : `-*:* AND -${existsQ}`;
  //     }

  //     const safeVal = typeof value === 'string'
  //       ? `"${this.escapeSolrQuery(value)}"`
  //       : value;

  //     const op = r.comparison === 'equals' ? '' : '-';
  //     return `${op}${field}:${safeVal}`;
  //   };

  //   /** Rekurzivně poskládá group‑tree. */
  //   const evalGroup = (g: KrameriusGroup): string | null => {
  //     const parts = g.rules
  //       .map(toFq)
  //       .filter(Boolean) as string[];

  //     if (!parts.length) { return null; }
  //     if (parts.length === 1) { return parts[0]; }

  //     const joiner = ` ${g.operator ?? 'AND'} `;
  //     return `(${parts.join(joiner)})`;
  //   };

  //   const groupFilters = src.groups
  //     .map(evalGroup)
  //     .filter(Boolean) as string[];

  //   if (!groupFilters.length) { return []; }

  //   if (groupFilters.length === 1) { return [groupFilters[0]]; }

  //   const joiner = ` ${src.operator ?? 'AND'} `;
  //   return [`(${groupFilters.join(joiner)})`];
  // }

  // private buildSolrFilterStrings(src: KrameriusQuery): string[] {

  //   const toFq = (r: KrameriusRule): string | null => {
  //     const def = this.krTranslate.getDefinition(r.key);
  //     const field = def ? (def.code || def.title || r.key) : r.key;
  //     if (!field) { return null; }

  //     // --- jen string hodnota (teď řešíme pouze string) ---
  //     const raw = r.value as string | null | undefined;
  //     const val = (raw ?? ''); // null/undefined -> ''

  //     // 1) prázdná hodnota => existence / neexistence pole
  //     if (val === '') {
  //       const exists = `${field}:[* TO *]`;
  //       return r.comparison === 'equals'
  //         ? exists                      // pole existuje (libovolná hodnota)
  //         : `*:* AND -(${exists})`;     // pole neexistuje (bez čistě negativního dotazu)
  //     }

  //     // 2) ne-prázdná hodnota => případné mapování na kód (jen pokud máme def)
  //     let finalVal = val;
  //     if (def) {
  //       // a) zkusit najít v definici (staticOptions)
  //       const defItems = def.staticOptions?.flatMap((g: any) => g.groupItems) ?? [];
  //       const byDef = defItems.find((i: any) => i?.groupItemTitle === val);
  //       if (byDef?.groupItemCode) {
  //         finalVal = byDef.groupItemCode;
  //       } else {
  //         // b) zkusit v pravidle (valueOptions) – fallback, když def nemá seznam
  //         const ruleItems = (r as any)?.valueOptions?.flatMap((g: any) => g.groupItems) ?? [];
  //         const byRule = ruleItems.find((i: any) => i?.groupItemTitle === val);
  //         if (byRule?.groupItemCode) {
  //           finalVal = byRule.groupItemCode;
  //         } else if (def.code === 'languages.facet') {
  //           // c) speciální mapování jazyků
  //           const langCode = this.krTranslate.toLanguageCode(val);
  //           if (langCode) finalVal = langCode;
  //         }
  //       }
  //     }
  //     // Pozn.: pokud nic z výše uvedeného nenašlo mapování, použije se přesně uživatelský string `val`.

  //     // 3) bezpečný Lucene výraz (bez URL-encodingu)
  //     const escaped = this.escapeSolrQuery(finalVal);
  //     const quoted = `"${escaped}"`;           // přesná shoda
  //     const op = r.comparison === 'equals' ? '' : '-';

  //     return `${op}${field}:${quoted}`;
  //   };

  //   // --- group strom beze změny ---
  //   const evalGroup = (g: KrameriusGroup): string | null => {
  //     const parts = g.rules.map(toFq).filter(Boolean) as string[];
  //     if (!parts.length) { return null; }
  //     if (parts.length === 1) { return parts[0]; }
  //     const joiner = ` ${g.operator ?? 'AND'} `;
  //     return `(${parts.join(joiner)})`;
  //   };

  //   const groupFilters = src.groups.map(evalGroup).filter(Boolean) as string[];
  //   if (!groupFilters.length) { return []; }
  //   if (groupFilters.length === 1) { return [groupFilters[0]]; }

  //   const joiner = ` ${src.operator ?? 'AND'} `;
  //   return [`(${groupFilters.join(joiner)})`];
  // }

  private buildSolrFilterStrings(src: KrameriusQuery): string[] {

    const splitCodes = (s: string | undefined | null): string[] =>
      (s ?? '').split(/\s*,\s*/).map(x => x.trim()).filter(Boolean);

    const toStartEnd = (codes: string[]): { start: string, end: string } | null => {
      if (codes.length < 2) return null;
      const by = (re: RegExp) => codes.find(c => re.test(c));
      const s = by(/\b(start|min)\b/i);
      const e = by(/\b(end|max)\b/i);
      if (s && e) return { start: s, end: e };
      const [c0, c1] = codes;            // fallback: "end, start"
      return { start: c1, end: c0 };
    };

    const isBlank = (v: any) => v === null || v === undefined || v === '';
    const isNum = (v: any) => typeof v === 'number' && isFinite(v);
    const toNum = (v: any): number | null => {
      if (isNum(v)) return v as number;
      const n = Number(v);
      return isFinite(n) ? n : null;
    };

    const negate = (expr: string) => `*:* AND -(${expr})`;
    const exists = (field: string) => `${field}:[* TO *]`;
    const toQuoted = (s: string) => `"${this.escapeSolrQuery(s)}"`;

    const fieldRange = (field: string, from: string | number | null, to: string | number | null): string | null => {
      if (from == null && to == null) return null;
      if (from != null && to != null) return `${field}:[${from} TO ${to}]`;
      if (from != null) return `${field}:[${from} TO *]`;
      return `${field}:[* TO ${to}]`;
    };

    // === DATE helpery ===
    const isISODateOnly = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
    const toDayStartZ = (s: string) => isISODateOnly(s) ? `${s}T00:00:00Z` : s;
    const toDayEndZ = (s: string) => isISODateOnly(s) ? `${s}T23:59:59.999Z` : s;

    const toFq = (r: KrameriusRule): string | null => {
      const def = this.krTranslate.getDefinition(r.key);
      const fieldRaw = def ? (def.code || def.title || r.key) : r.key;
      if (!fieldRaw) return null;

      const codes = splitCodes(fieldRaw);
      const singleField = codes[0];
      const se = toStartEnd(codes);

      // === STRINGY ===
      if (r.inputType === 'text' || r.inputType === 'dropdown' || r.inputType === 'autocompleter') {
        const raw = r.value as string | null | undefined;
        const val = (raw ?? '');
        if (val === '') {
          const ex = exists(singleField);
          return r.comparison === 'equals' ? ex : negate(ex);
        }
        let finalVal = val;
        if (def) {
          const defItems = def.staticOptions?.flatMap((g: any) => g.groupItems) ?? [];
          const byDef = defItems.find((i: any) => i?.groupItemTitle === val);
          if (byDef?.groupItemCode) {
            finalVal = byDef.groupItemCode;
          } else {
            const ruleItems = (r as any)?.valueOptions?.flatMap((g: any) => g.groupItems) ?? [];
            const byRule = ruleItems.find((i: any) => i?.groupItemTitle === val);
            if (byRule?.groupItemCode) {
              finalVal = byRule.groupItemCode;
            } else if (def.code === 'languages.facet') {
              const langCode = this.krTranslate.toLanguageCode(val);
              if (langCode) finalVal = langCode;
            }
          }
        }
        const term = `${singleField}:${toQuoted(finalVal)}`;
        return r.comparison === 'equals' ? term : `-${term}`;
      }

      // === TOGGLE ===
      if (r.inputType === 'toggle') {
        const b = (typeof r.value === 'boolean') ? r.value
          : (typeof r.value === 'string') ? (r.value === 'true') : null;
        if (b === null) {
          const ex = exists(singleField);
          return r.comparison === 'equals' ? ex : negate(ex);
        }
        const term = `${singleField}:${b ? 'true' : 'false'}`;
        return r.comparison === 'equals' ? term : `-${term}`;
      }

      // === NUMBER ===
      if (r.inputType === 'number') {
        const n = toNum(r.value);
        if (n == null) return null;
        if (!se) {
          const term = `${singleField}:${n}`;
          return r.comparison === 'equals' ? term : `-${term}`;
        }
        const positive = `(${se.start}:[* TO ${n}] AND ${se.end}:[${n} TO *])`;
        return r.comparison === 'equals' ? positive : negate(positive);
      }

      // === DATE (single) – **opraveno na ISO s časem** ===
      if (r.inputType === 'date') {
        const raw = (r.value ?? '') as string;
        const v = raw.trim();
        if (!v) return null;

        if (!se) {
          // jediné pole: den jako uzavřený interval
          const expr = fieldRange(singleField, toDayStartZ(v), toDayEndZ(v));
          if (!expr) return null;
          return r.comparison === 'equals' ? expr : negate(expr);
        }
        // dvě pole (min/max) – membership do intervalu dokumentu
        const positive = `(${se.start}:[* TO ${toDayEndZ(v)}] AND ${se.end}:[${toDayStartZ(v)} TO *])`;
        return r.comparison === 'equals' ? positive : negate(positive);
      }

      // === RANGE: NUMBER ===
      if (r.inputType === 'range:number') {
        const from = toNum(r.value?.from);
        const to = toNum(r.value?.to);
        if (!se) {
          const expr = fieldRange(singleField, from, to);
          if (!expr) return null;
          return r.comparison === 'equals' ? expr : negate(expr);
        }
        if (from == null && to == null) return null;
        const condA = (to != null) ? `${se.start}:[* TO ${to}]` : null;
        const condB = (from != null) ? `${se.end}:[${from} TO *]` : null;
        const parts = [condA, condB].filter(Boolean) as string[];
        const positive = parts.length === 1 ? parts[0]! : `(${parts.join(' AND ')})`;
        return r.comparison === 'equals' ? positive : negate(positive);
      }

      // === RANGE: DATE – **opraveno na ISO s časem** ===
      if (r.inputType === 'range:date') {
        const fromRaw: string = (r.value?.from || '').trim();
        const toRaw: string = (r.value?.to || '').trim();
        const fromZ = fromRaw ? toDayStartZ(fromRaw) : null;
        const toZ = toRaw ? toDayEndZ(toRaw) : null;

        if (!se) {
          const expr = fieldRange(singleField, fromZ, toZ);
          if (!expr) return null;
          return r.comparison === 'equals' ? expr : negate(expr);
        }
        if (!fromZ && !toZ) return null;
        const condA = toZ ? `${se.start}:[* TO ${toZ}]` : null;
        const condB = fromZ ? `${se.end}:[${fromZ} TO *]` : null;
        const parts = [condA, condB].filter(Boolean) as string[];
        const positive = parts.length === 1 ? parts[0]! : `(${parts.join(' AND ')})`;
        return r.comparison === 'equals' ? positive : negate(positive);
      }

      // fallback
      const raw = String(r.value ?? '');
      if (raw === '') {
        const ex = exists(singleField);
        return r.comparison === 'equals' ? ex : negate(ex);
      }
      const term = `${singleField}:${toQuoted(raw)}`;
      return r.comparison === 'equals' ? term : `-${term}`;
    };

    const evalGroup = (g: KrameriusGroup): string | null => {
      const parts = g.rules.map(toFq).filter(Boolean) as string[];
      if (!parts.length) return null;
      if (parts.length === 1) return parts[0];
      const joiner = ` ${g.operator ?? 'AND'} `;
      return `(${parts.join(joiner)})`;
    };

    const groupFilters = src.groups.map(evalGroup).filter(Boolean) as string[];
    if (!groupFilters.length) return [];
    if (groupFilters.length === 1) return [groupFilters[0]];
    const joiner = ` ${src.operator ?? 'AND'} `;
    return [`(${groupFilters.join(joiner)})`];
  }





  searchQuery(): void {

    /* 1. Ulož kopii pro případné „Zpět“ a pro „uložené dotazy“ */
    this.searchedQuery = JSON.parse(JSON.stringify(this.query));

    /* 2. Vygeneruj FQ filtry */
    const fqs = this.buildSolrFilterStrings(this.query);
    /* ---- překlad řádků & sloupců na facet‑field ----------------- */
    const rowsFacet = this.getFacetField(this.query.rows);
    const colsFacet = this.getFacetField(this.query.columns);

    this.rowsFacetValues = [];
    this.colsFacetValues = [];

    this.libsInColumns = this.query.columns === this.krameriusIndexesName;

    /* 3. Scénář  A  – více knihoven (rows = Indexy krameriů) */
    if (!this.query.libraryCode) {
      this.setVisibleView('aggs-multi');
      this.colsFacetName = colsFacet;
      this.rowsFacetName = rowsFacet;

      /* iterace přes vybrané knihovny zůstává, pouze se předá nové ˙fqs˙ */
      this.selectedLibrariesData.forEach(lib => {
        lib.loadingAggs = true;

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
            error: () => {
              lib.loadingAggs = false;
              this.checkIfAllLibrariesDataLoaded();
            }
          });
      });
      return;
    }

    /* 4. Scénář B – dvoj-agregace nad jedním indexem ---------------- */
    /* 4. Scénář B – dvoj-agregace nad jedním indexem ---------------- */
    if (this.query.rows !== '' || this.query.columns !== '') {

      this.setVisibleView('aggs-double');
      this.doubleAggsLibrary = this.allLoadedLibraries.find(l => l.code === this.query.libraryCode)!;
      this.tableDoubleAggsLoading = true;

      const rowsFacet = this.getFacetField(this.query.rows);
      const colsFacet = this.getFacetField(this.query.columns);

      this.apiKramerius
        .searchDoubleAgg(this.doubleAggsLibrary.url, fqs, rowsFacet, colsFacet)
        .subscribe({
          next: res => {
            // === NOVĚ: rozlišení 2D vs 1D ===
            if (rowsFacet && colsFacet) {
              // standardní 2D
              this.doubleAggsData = res;
              this.rowsFacetName = rowsFacet;
              this.rowsFacetValues = Object.keys(res);
              this.colsFacetName = colsFacet;
              this.colsFacetValues = Array.from(
                new Set(Object.values(res).flatMap((r: any) => Object.keys(r)))
              ).sort((a, b) => a.localeCompare(b, 'cs'));
            } else if (rowsFacet && !colsFacet) {
              // 1D přes řádky → sloupce = Celkem
              const norm = this.normalizeSingleAxisTo2D(res, 'rows');
              this.doubleAggsData = norm;
              this.rowsFacetName = rowsFacet;
              this.rowsFacetValues = Object.keys(norm).sort((a, b) => a.localeCompare(b, 'cs'));
              this.colsFacetName = '';
              this.colsFacetValues = [this.TOTAL_KEY];
            } else if (!rowsFacet && colsFacet) {
              // 1D přes sloupce → řádky = Celkem
              const norm = this.normalizeSingleAxisTo2D(res, 'cols');
              this.doubleAggsData = norm;
              this.rowsFacetName = '';
              this.rowsFacetValues = [this.TOTAL_KEY];
              this.colsFacetName = colsFacet;
              // v norm je všechno pod TOTAL_KEY
              this.colsFacetValues = Object.keys(norm[this.TOTAL_KEY] || {}).sort((a, b) => a.localeCompare(b, 'cs'));
            }

            this.tableDoubleAggsLoading = false;
          },
          error: () => this.tableDoubleAggsLoading = false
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
      false
    );
  }


  checkIfAllLibrariesDataLoaded() {
    const allLoaded = this.selectedLibrariesData.every((library) => !library.loadingAggs);

    if (allLoaded) {
      this.allLibrariesDataLoadedSubject.next();
    }
  }

  onChangeRows(value: any, search: boolean = false) {
    this.query.modifiedAfterSearch = true;
    this.query.rows = value.itemTitle;

    if (this.query.columns === this.krameriusIndexesName && this.query.rows === this.krameriusIndexesName) {
      this.query.columns = '';
    }

    if (search) {
      this.searchQuery();
    }
  }

  onClearRows(search: boolean = false) {
    this.query.modifiedAfterSearch = true;
    this.query.rows = '';

    if (this.query.columns !== this.krameriusIndexesName && this.query.libraryCode === '') {
      this.query.columns = this.krameriusIndexesName;
    }

    if (search) {
      this.searchQuery();
    }
  }

  onChangeCols(value: any, search: boolean = false) {
    this.query.modifiedAfterSearch = true;
    this.query.columns = value.itemTitle;
    if (this.query.columns === this.krameriusIndexesName && this.query.rows === this.krameriusIndexesName) {
      this.query.rows = '';
    }

    if (search) {
      this.searchQuery();
    }
  }


  onClearCols(search: boolean = false) {
    this.query.modifiedAfterSearch = true;
    this.query.columns = '';

    if (this.query.rows !== this.krameriusIndexesName && this.query.libraryCode === '') {
      this.query.rows = this.krameriusIndexesName;
    }

    if (search) {
      this.searchQuery();
    }
  }

  onChangeIndex(value: any, search: boolean = false) {
    if (this.visibleView === 'records') {
      this.recordsLibrary = this.allLoadedLibraries
        .find(l => l.code === value.itemCode)!;
      console.log(this.recordsLibrary);

      if (this.previousView === 'search') {
        this.searchedQuery.libraryCode = this.recordsLibrary.code;
      }

      this.page = 1;
      this.startSearchTableRecords();
      return;
    }

    this.query.modifiedAfterSearch = true;

    this.query.libraryCode = value.itemCode !== '' ? value.itemCode : value.groupCode;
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

    if (this.query.rows === '' && this.query.columns !== this.krameriusIndexesName) {
      this.query.rows = this.krameriusIndexesName;
    }

    if (search) {
      this.searchQuery();
    }
  }

  onChangeColsFilter(value: any, search = false) {
    console.log(value);

    if (this.doubleAggColFilter) {
      this.doubleAggColFilter.filterValue = value;
    }

    this.startSearchTableRecords();
  }

  onChangeRowsFilter(value: any, search = false) {
    console.log(value);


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

    let field = def.code || def.title;
    if (field.includes(', ')) {
      const parts = field.split(/,\s*/);
      const facet = parts.find(p => p.includes('.facet'));
      field = facet ?? parts[0];
    }
    return field;
  }


  startSearchTableRecords() {
    this.tableRecordsLoading = true;

    const fqs = this.buildSolrFilterStrings(this.query);

    const extra: string[] = [];

    if (this.doubleAggRowFilter) {
      const r = this.doubleAggRowFilter;
      extra.push(`${r.filterName}:${r.filterValue}`);
    }

    if (this.doubleAggColFilter) {
      const c = this.doubleAggColFilter;
      extra.push(`${c.filterName}:${c.filterValue}`);
    }

    if (extra.length === 1) {
      fqs.push(extra[0]);
    } else if (extra.length === 2) {
      fqs.push(`(${extra[0]} AND ${extra[1]})`);
    }

    this.apiKramerius
      .searchResults(this.recordsLibrary?.url,
        fqs,
        this.recordsTableSortingColumn,
        this.sortOrder,
        this.itemsPerPage,
        this.page - 1)
      .subscribe({
        next: (response: any) => {

          this.solrDataForTable = response.docs.map((doc: any) => {
            const baseUrl = `https://dk.kramerius.org/${this.recordsLibrary.code}/`;
            const url = `${baseUrl}uuid/${doc['pid']}`;

            return {
              pid: doc.pid,
              rootTitle: doc['root.title'],
              titleSearch: doc['title.search'],
              dateStr: doc['date.str'],
              model: doc.model,
              url,
              doc
            };
          });

          this.solrResults = response.docs;
          this.resultsCount = response.numFound;
          this.tableRecordsLoading = false;
        },
        error: () => {
          console.error('Chyba při načítání výsledků.');
          this.tableRecordsLoading = false;
        }
      });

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
      údaje: 'json',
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
            const baseUrl = `https://dk.kramerius.org/${this.recordsLibrary.code}/`;
            const url = `${baseUrl}uuid/${doc['pid']}`;

            return {
              pid: doc.pid,
              rootTitle: doc['root.title'],
              titleSearch: doc['title.search'],
              dateStr: doc['date.str'],
              model: doc.model,
              url
            }
          });
        }
        else {
          responseModified = response;
          if (type === 'solr' || type === 'údaje') {
            console.log(response);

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
      údaje: `${baseUrl}/search/api/client/v7.0/search?q=pid:"${pid}"`,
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
    // return this.startSearchTableRecords();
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
      if (!ruleDef.code || ruleDef.code.trim() === '') {
        return (ruleDef.title || '').trim();
      }
      const parts = ruleDef.code.split(/,\s*/).map(p => p.trim()).filter(Boolean);
      const facetPart = parts.find(p => p.includes('facet'));
      return (facetPart ?? parts[0]);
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
    this.libraryDialogOpenSubject.next();
  }

  escapeSolrQuery(value: string): string {
    const v = (value ?? '').toString();
    if (v === '') return '""';
    const escaped = v.replace(/([+\-!(){}\[\]^"~*?:\\/]|&&|\|\|)/g, '\\$1');
    return /\s/.test(v) ? `"${escaped}"` : escaped;
  }

  addTableColumn(fieldCode: string) {
    const code = (fieldCode || '').trim();
    if (!code) return;

    if (!this.recordsTableColumns.includes(code)) {
      this.recordsTableColumns = [...this.recordsTableColumns, code];
      console.log(this.recordsTableColumns);

      this.persistColumns();
      this.query.tableFields = [...this.recordsTableColumns];
      this.page = 1;
      this.startSearchTableRecords();
    }
  }

  /** odeber sloupec (pokud je), ulož a refreshni data */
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

  /** přesuň sloupec podle indexů (ohraničení safe), ulož a volitelně refresh */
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

  /** rychlé posuny (pro tlačítka „vlevo/vpravo“ v UI) */
  moveColumnLeft(code: string) {
    const idx = this.recordsTableColumns.indexOf(code);
    if (idx > 0) this.moveTableColumn(idx, idx - 1);
  }
  moveColumnRight(code: string) {
    const idx = this.recordsTableColumns.indexOf(code);
    if (idx !== -1 && idx < this.recordsTableColumns.length - 1) this.moveTableColumn(idx, idx + 1);
  }

  /** reset na výchozí pořadí/obsah, ulož a refresh */
  resetTableColumns() {
    this.recordsTableColumns = [...this.DEFAULT_TABLE_COLUMNS];
    this.persistColumns();
    this.query.tableFields = [...this.recordsTableColumns];
    this.page = 1;
    this.startSearchTableRecords();
  }

  /** helper: načti uložené sloupce (JSON string) nebo vrať default */
  private loadColumnsFromStorageOrDefault(): string[] {
    try {
      const raw = LocalStorage.getStringProperty(this.COLUMNS_LS_KEY);
      if (!raw) return [...this.DEFAULT_TABLE_COLUMNS];

      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // očisti: jen neprázdné unikátní stringy
        const uniq = Array.from(new Set(parsed.filter(x => typeof x === 'string' && x.trim() !== '').map(x => x.trim())));
        return uniq.length ? uniq : [...this.DEFAULT_TABLE_COLUMNS];
      }
    } catch { }
    return [...this.DEFAULT_TABLE_COLUMNS];
  }

  /** helper: ulož aktuální pořadí do LS */
  private persistColumns() {
    try {
      LocalStorage.setStringProperty(this.COLUMNS_LS_KEY, JSON.stringify(this.recordsTableColumns));
    } catch { }
  }

  /** čtení hodnoty buňky pro libovolné pole (aliasy i raw Solr doc) */
  getCell(row: any, field: string): any {
    if (field === 'pid') return row.pid ?? '';
    if (field === 'root.title') return row.rootTitle ?? '';
    if (field === 'title.search') return row.titleSearch ?? '';
    if (field === 'date.str') return row.dateStr ?? '';
    if (field === 'model') return row.model ?? '';
    if (field === 'url') return row.url ?? '';

    // ostatní pole z raw dokumentu
    const v = row?.doc?.[field];
    if (Array.isArray(v)) return v.join('; ');
    return v ?? '';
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


// searchQuery(): void {
//   this.visibleView = 'aggs';
//   this.selectedLibrariesData.forEach(library => {
//     library.loadingAggs = true;

//     const query = this.query;
//     const sortField = this.recordsTableSortingColumn;
//     const sortOrder = this.sortOrder || 'asc';
//     const rows = 0;
//     const start = 0;

//     this.apiKramerius.search(library.url, query, this.additionalColumnsFilterName, sortField, sortOrder, rows, start).subscribe({
//       next: (response: any) => {
//         const facetFields = response.facet_counts?.facet_fields || {};
//         const facetData = facetFields[this.additionalColumnsFilterName] || [];

//         library.aggregations = {
//           [this.additionalColumnsFilterName]: this.parseFacetWithCounts(facetData)
//         };

//         const totalCount = response.response?.numFound || 0;
//         library.pageCount = totalCount;
//         library.loadingAggs = false;

//         const newKeys = Object.keys(library.aggregations[this.additionalColumnsFilterName] || {});
//         newKeys.forEach(key => {
//           if (!this.additionalColumnsValueList.includes(key)) {
//             this.additionalColumnsValueList.push(key);
//           }
//         });

//         this.checkIfAllLibrariesDataLoaded();
//       },
//       error: () => {
//         library.loadingAggs = false;
//         console.error(`Chyba při načítání agregací z ${library.url}`);
//         this.checkIfAllLibrariesDataLoaded();
//       }
//     });
//   });
// }

// loadStructuredFacetValues(
//   libraries: KrameriusLibrary[],
//   fieldName: string
// ): Observable<StructuredDropdownItem[]> {

//   const facetRequests = libraries.map(lib =>
//     this.fetchFacetFieldValues(lib, fieldName)
//   );

//   return forkJoin(facetRequests).pipe(
//     // 1. sjednotíme a setřídíme unikátní hodnoty
//     map(listOfArrays =>
//       Array.from(new Set(listOfArrays.flat())).sort((a, b) =>
//         a.localeCompare(b, 'cs')
//       )
//     ),
//     // 2. převedeme na strukturované položky
//     map(uniqueValues =>
//       uniqueValues.map(value => ({
//         groupItemTitle: value,
//         groupItemCode: '',
//         iconLeft: ''
//       }))
//     )
//   );
// }


// loadUniqueFacetValues(libraries: KrameriusLibrary[], fieldName: string): Observable<string[]> {
//   const facetRequests = libraries.map(lib => this.fetchFacetFieldValues(lib, fieldName));

//   return forkJoin(facetRequests).pipe(
//     map(listOfArrays => Array.from(new Set(listOfArrays.flat())).sort((a, b) =>
//       a.localeCompare(b, 'cs')))
//   );
// }

// private fetchFacetFieldValues(lib: KrameriusLibrary, fieldName: string): Observable<string[]> {
//   const params = new HttpParams()
//     .set('q', '*:*')
//     .set('rows', '0')
//     .set('facet', 'true')
//     .set('facet.field', fieldName)
//     .set('facet.mincount', '1')
//     .set('facet.limit', '1000')
//     .set('facet.contains.ignoreCase', 'true');

//   return this.http.get<any>(`${lib.url}/search/api/client/v7.0/search`, { params }).pipe(
//     map(res => {
//       const raw = res.facet_counts?.facet_fields?.[fieldName] ?? [];
//       const values: string[] = [];
//       for (let i = 0; i < raw.length; i += 2) { values.push(raw[i]); }
//       return values;
//     }),
//     catchError(err => {
//       console.error(`Chyba při čtení facetu ${fieldName} z ${lib.code}`, err);
//       return of([]);
//     })
//   );
// }


// // /** Stáhne ze všech knihoven unikátní jazyky a vrátí ve formátu StructuredDropdownItem[] */
// loadUniqueLanguages(libraries: KrameriusLibrary[]): Observable<StructuredDropdownItem[]> {

//   /* ◂ 1 – z každé knihovny vyžádej facet seznam jazyků ▸ */
//   const facetRequests = libraries.map(lib => this.fetchLanguagesFacet(lib));

//   return forkJoin(facetRequests).pipe(
//     /* ◂ 2 – sjednotit a unikátní ▸ */
//     map(listOfArrays => Array.from(new Set(listOfArrays.flat()))),

//     /* ◂ 3 – překlad kód → název + zabalení do struktury ▸ */
//     map(uniqueCodes => uniqueCodes.map(code => ({
//       groupItemTitle: this.LANGUAGE_LABELS[code] ?? code,
//       groupItemCode: this.LANGUAGE_LABELS[code] ? code : ''
//     }))),

//     /* ◂ 4 – abecedně podle title ▸ */
//     map(items => items.sort((a, b) =>
//       a.groupItemTitle.localeCompare(b.groupItemTitle, 'cs'))
//     )
//   );
// }

// // /* ---------- privátní helper ---------- */
// private fetchLanguagesFacet(lib: KrameriusLibrary): Observable<string[]> {

//   const params = new HttpParams()
//     .set('q', '*:*')
//     .set('rows', '0')
//     .set('facet', 'true')
//     .set('facet.field', 'languages.facet')
//     .set('facet.mincount', '1')
//     .set('facet.limit', '1000')                 // dostatečně velký limit
//     .set('facet.contains.ignoreCase', 'true')

//   return this.http.get<any>(`${lib.url}/search/api/client/v7.0/search`, { params }).pipe(
//     map(res => {
//       const raw = res.facet_counts?.facet_fields?.['languages.facet'] ?? [];
//       const codes: string[] = [];
//       for (let i = 0; i < raw.length; i += 2) { codes.push(raw[i]); }
//       return codes;
//     }),
//     catchError(err => {
//       console.error(`Chyba při čtení jazyků z ${lib.code}`, err);
//       return of([]);            // selže? → nic nevrací, ostatní knihovny běží dál
//     })
//   );
// }


// changeCurrentRecordByPid(pid: string): void {
//   if (index >= 0 && index < this.solrDataForTable.length) {
//     this.currentRecordIndex = index;
//     this.currentSolrRecord = this.solrResults[this.currentRecordIndex];
//   }
// }
