import { EventEmitter, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, combineLatest, forkJoin, of, throwError } from 'rxjs';
import { catchError, map, take, tap } from 'rxjs/operators';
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
  ruleKeyAggItems: StructuredDropdownGroup[] = [];
  structuredLibraries: StructuredDropdownGroup[] = [];

  private valueOptionsCache = new Map<string, StructuredDropdownGroup[]>();


  public pendingLibrariesCodes: string[] | null = null;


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

  recordsTableColumns: string[] = [
    'pid',
    'root.title',
    'title.search',
    'date.str',
    'model',
    'url'
  ];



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

    if (this.visibleView === 'search') {
      this.query = this.searchedQuery;
    }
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

  /** Doplní UI metadata k pravidlům: inputType, userSelected a valueOptions pro statické dropdowny. */
  private hydrateRuleUIMetadata(q: KrameriusQuery): void {
    for (const g of q.groups ?? []) {
      for (const r of g.rules ?? []) {
        if (!r?.key) continue;

        const def = this.krTranslate.getDefinition(r.key);
        if (!def) continue;

        // inputType podle definice (necháváme uložené value beze změny)
        r.inputType = def.inputType || r.inputType;
        r.userSelected = true;

        // toggle – pokud nebyla hodnota uložená, nastav default true
        if (def.inputType === 'toggle' && (r.value === null || r.value === undefined)) {
          r.value = true;
        }

        // statické dropdowny – dohrajem options (s cache, ať to nevoláme opakovaně)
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
          // pro jistotu zruš options, pokud dané pole statické není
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

  private buildSolrFilterStrings(src: KrameriusQuery): string[] {

    const toFq = (r: KrameriusRule): string | null => {
      const def = this.krTranslate.getDefinition(r.key);
      const field = def ? (def.code || def.title || r.key) : r.key;
      if (!field) { return null; }

      // --- jen string hodnota (teď řešíme pouze string) ---
      const raw = r.value as string | null | undefined;
      const val = (raw ?? ''); // null/undefined -> ''

      // 1) prázdná hodnota => existence / neexistence pole
      if (val === '') {
        const exists = `${field}:[* TO *]`;
        return r.comparison === 'equals'
          ? exists                      // pole existuje (libovolná hodnota)
          : `*:* AND -(${exists})`;     // pole neexistuje (bez čistě negativního dotazu)
      }

      // 2) ne-prázdná hodnota => případné mapování na kód (jen pokud máme def)
      let finalVal = val;
      if (def) {
        // a) zkusit najít v definici (staticOptions)
        const defItems = def.staticOptions?.flatMap((g: any) => g.groupItems) ?? [];
        const byDef = defItems.find((i: any) => i?.groupItemTitle === val);
        if (byDef?.groupItemCode) {
          finalVal = byDef.groupItemCode;
        } else {
          // b) zkusit v pravidle (valueOptions) – fallback, když def nemá seznam
          const ruleItems = (r as any)?.valueOptions?.flatMap((g: any) => g.groupItems) ?? [];
          const byRule = ruleItems.find((i: any) => i?.groupItemTitle === val);
          if (byRule?.groupItemCode) {
            finalVal = byRule.groupItemCode;
          } else if (def.code === 'languages.facet') {
            // c) speciální mapování jazyků
            const langCode = this.krTranslate.toLanguageCode(val);
            if (langCode) finalVal = langCode;
          }
        }
      }
      // Pozn.: pokud nic z výše uvedeného nenašlo mapování, použije se přesně uživatelský string `val`.

      // 3) bezpečný Lucene výraz (bez URL-encodingu)
      const escaped = this.escapeSolrQuery(finalVal);
      const quoted = `"${escaped}"`;           // přesná shoda
      const op = r.comparison === 'equals' ? '' : '-';

      return `${op}${field}:${quoted}`;
    };

    // --- group strom beze změny ---
    const evalGroup = (g: KrameriusGroup): string | null => {
      const parts = g.rules.map(toFq).filter(Boolean) as string[];
      if (!parts.length) { return null; }
      if (parts.length === 1) { return parts[0]; }
      const joiner = ` ${g.operator ?? 'AND'} `;
      return `(${parts.join(joiner)})`;
    };

    const groupFilters = src.groups.map(evalGroup).filter(Boolean) as string[];
    if (!groupFilters.length) { return []; }
    if (groupFilters.length === 1) { return [groupFilters[0]]; }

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
    if (this.query.rows !== '' || this.query.columns !== '') {

      this.setVisibleView('aggs-double');
      this.doubleAggsLibrary = this.allLoadedLibraries.find(l => l.code === this.query.libraryCode)!;
      this.tableDoubleAggsLoading = true;

      this.apiKramerius
        .searchDoubleAgg(this.doubleAggsLibrary.url, fqs, rowsFacet, colsFacet)
        .subscribe({
          next: res => {
            /* --------------------------------------------
             * 1. Ulož hrubá data        → doubleAggsData
             * 2. Předpřiprav seznam řádků/ sloupců
             * -------------------------------------------*/
            this.doubleAggsData = res;                       // celý objekt
            this.rowsFacetName = rowsFacet;                 // např. rights
            this.rowsFacetValues = Object.keys(res);          // dnnto, onsite…
            this.colsFacetName = colsFacet;                 // např. model
            this.colsFacetValues =
              Array.from(
                new Set(
                  Object.values(res).flatMap(r => Object.keys(r)) // page, monograph…
                )
              ).sort((a, b) => a.localeCompare(b, 'cs'));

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
    if (search) {
      this.searchQuery();
    }
  }

  onClearRows(search: boolean = false) {
    this.query.modifiedAfterSearch = true;
    this.query.rows = '';
    if (search) {
      this.searchQuery();
    }
  }

  onChangeCols(value: any, search: boolean = false) {
    this.query.modifiedAfterSearch = true;
    this.query.columns = value.itemTitle;

    if (search) {
      this.searchQuery();
    }
  }


  onClearCols(search: boolean = false) {
    this.query.modifiedAfterSearch = true;
    this.query.columns = '';

    if (search) {
      this.searchQuery();
    }
  }

  onChangeIndex(value: any, search: boolean = false) {
    if (this.visibleView === 'records') {
      this.recordsLibrary = this.allLoadedLibraries
        .find(l => l.code === this.query.libraryCode)!;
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
      .searchResults(this.recordsLibrary.url,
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

  /**
 * Vrátí návrhy pro autocompleter podle definice pravidla (RuleDefinition).
 *
 * - pokud je v definici `.code` prázdné → hledáme v poli `title`
 * - pokud je `.code` vyplněné
 *   • rozdělíme podle „, “ → vezmeme tu část, která obsahuje „facet“
 *   • pokud žádná „facet“ neobsahuje, vezmeme první
 *
 * Pro `.facet` pole používáme rychlý *facet‑contains* dotaz (rows = 0).  
 * Pro ostatní pole spadneme na původní „`${field}:${term}*` + rows 40“.
 */
  getAutocompleteResults(
    searchTerm: string,
    library: KrameriusLibrary,
    ruleDef: RuleDefinition
  ): Observable<string[]> {

    /* ---------- 1. vyber pole ------------------------------ */
    const field = (() => {
      if (!ruleDef.code) { return ruleDef.title; }

      const parts = ruleDef.code.split(/,\s*/).map(p => p.trim());
      const facetPart = parts.find(p => p.includes('facet'));
      return facetPart ?? parts[0];
    })();

    const baseUrl = library.url;

    /* ---------- 2. pole je .facet ? ------------------------- */
    const isFacetField = field.includes('facet');

    /* ---------- 3a. FACET průzkum (rychlý) ------------------ */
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
        .set('fq', '(model:periodical^10 OR model:monograph^8 OR model:map^2 OR model:graphic^2 OR model:archive^2 OR model:manuscript^2 OR model:soundrecording^2 OR model:sheetmusic^2 OR model:convolute^2 OR (model:collection AND collection.is_standalone:true)^2 OR model:monographunit^2 OR model:supplement^2 OR model:article^2)');

      return this.http.get<any>(`${baseUrl}/search/api/client/v7.0/search`, { params }).pipe(
        map(res => {
          const raw = res.facet_counts?.facet_fields?.[field] ?? [];
          /* facet vrací [value, count, value, count…] */
          const values: string[] = [];
          for (let i = 0; i < raw.length; i += 2) { values.push(raw[i]); }
          return values;
        }),
        catchError(err => {
          console.error(`Facet autocomplete selhal (${library.code})`, err);
          return of([]);
        })
      );
    }

    /* ---------- 3b. Standardní dotaz ------------------------ */
    const query = `${field}:${searchTerm}*`;

    const params = new HttpParams()
      .set('q', query)
      .set('rows', '40')
      .set('fl', field);

    const isMultivalued = this.apiKramerius.allFieldTypes[field]?.multivalued ?? false;

    return this.http.get<any>(`${baseUrl}/search/api/client/v7.0/search`, { params }).pipe(
      map(res => {
        const docs = res.response?.docs ?? [];
        const hits: string[] = [];

        docs.forEach((doc: any) => {
          const vals = isMultivalued
            ? (Array.isArray(doc[field]) ? doc[field] : [])
            : (typeof doc[field] === 'string' ? [doc[field]] : []);

          vals.forEach((v: any) => {
            if (v.toLowerCase().startsWith(searchTerm.toLowerCase())) { hits.push(v); }
          });
        });

        /* unikátní */
        return [...new Set(hits)];
      }),
      catchError(err => {
        console.error(`Autocomplete selhal (${library.code})`, err);
        return of([]);
      })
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

// private readonly LANGUAGE_LABELS: Record<string, string> = {
//   "aar": "afarština",
//   "abk": "abcházština",
//   "ave": "avestánština",
//   "afr": "afrikánština",
//   "aka": "akanština",
//   "amh": "amharština",
//   "arg": "aragonština",
//   "ara": "arabština",
//   "asm": "ásámština",
//   "ava": "avarština",
//   "aym": "ajmarština",
//   "aze": "ázerbájdžánština",
//   "bak": "baškirština",
//   "bel": "běloruština",
//   "bul": "bulharština",
//   "bih": "bihárština",
//   "bis": "bislamština",
//   "bam": "bambarština",
//   "ben": "bengálština",
//   "tib": "tibetština",
//   "bod": "tibetština",
//   "bre": "bretonština",
//   "bos": "bosenština",
//   "cat": "katalánština",
//   "che": "čečenština",
//   "cha": "chamorro",
//   "cos": "korsičtina",
//   "cre": "kríjština",
//   "cze": "čeština",
//   "ces": "čeština",
//   "chu": "staroslověnština",
//   "chv": "čuvaština",
//   "wel": "velština",
//   "cym": "velština",
//   "dan": "dánština",
//   "ger": "němčina",
//   "deu": "němčina",
//   "div": "divehi",
//   "dzo": "dzongkha",
//   "ewe": "eveština",
//   "gre": "řečtina",
//   "ell": "řečtina",
//   "eng": "angličtina",
//   "epo": "esperanto",
//   "spa": "španělština",
//   "est": "estonština",
//   "baq": "baskičtina",
//   "eus": "baskičtina",
//   "per": "perština",
//   "fas": "perština",
//   "ful": "fulbština",
//   "fin": "finština",
//   "fij": "fidžijština",
//   "fao": "faerština",
//   "fre": "francouzština",
//   "fra": "francouzština",
//   "fry": "západofríština",
//   "gle": "irština",
//   "gla": "skotská gaelština",
//   "glg": "galicijština",
//   "grn": "guaraní",
//   "guj": "gudžarátština",
//   "glv": "manština",
//   "hau": "hauština",
//   "heb": "hebrejština",
//   "hin": "hindština",
//   "hmo": "hiri motu",
//   "scr": "chorvatština",
//   "hrv": "chorvatština",
//   "hat": "haitština",
//   "hun": "maďarština",
//   "arm": "arménština",
//   "hye": "arménština",
//   "her": "hererština",
//   "ina": "interlingua",
//   "ind": "indonéština",
//   "ile": "interlingue",
//   "ibo": "igbo",
//   "iii": "yi",
//   "ipk": "inupiaq",
//   "ido": "ido",
//   "ice": "islandština",
//   "isl": "islandština",
//   "ita": "italština",
//   "iku": "inuitština",
//   "jpn": "japonština",
//   "jav": "javánština",
//   "geo": "gruzínština",
//   "kat": "gruzínština",
//   "kon": "konžština",
//   "kik": "kikujština",
//   "kua": "kuanyama",
//   "kaz": "kazaština",
//   "kal": "grónština",
//   "khm": "khmerština",
//   "kan": "kannadština",
//   "kor": "korejština",
//   "kau": "kanurijština",
//   "kas": "kašmírština",
//   "kur": "kurdština",
//   "kom": "komijština",
//   "cor": "kornština",
//   "kir": "kyrgyzština",
//   "lat": "latina",
//   "ltz": "lucemburština",
//   "lug": "gandština",
//   "lim": "limburština",
//   "lin": "ngalština",
//   "lao": "laoština",
//   "lit": "litevština",
//   "lub": "lubština",
//   "lav": "lotyština",
//   "mlg": "malgaština",
//   "mah": "maršálština",
//   "mao": "maorština",
//   "mri": "maorština",
//   "mac": "makedonština",
//   "mkd": "makedonština",
//   "mal": "malajámština",
//   "mon": "mongolština",
//   "mol": "moldavština",
//   "mar": "maráthština",
//   "may": "malajština",
//   "msa": "malajština",
//   "mlt": "maltština",
//   "bur": "barmština",
//   "mya": "barmština",
//   "nau": "nauruština",
//   "nob": "bokmål",
//   "nde": "severní ndebelština",
//   "nep": "nepálština",
//   "ndo": "ndonga",
//   "dut": "nizozemština",
//   "nld": "nizozemština",
//   "nno": "nynorsk",
//   "nor": "norština",
//   "nbl": "jižní ndebelština",
//   "nav": "navažština",
//   "nya": "čičevština",
//   "oci": "okcitánština",
//   "oji": "odžibvejština",
//   "orm": "oromština",
//   "ori": "urijština",
//   "oss": "osetština",
//   "pan": "paňdžábština",
//   "pli": "páli",
//   "pol": "polština",
//   "pus": "paštština",
//   "por": "portugalština",
//   "que": "kečuánština",
//   "roh": "rétorománština",
//   "run": "kirundština",
//   "rum": "rumunština",
//   "ron": "rumunština",
//   "rus": "ruština",
//   "kin": "rwandština",
//   "san": "sanskrt",
//   "srd": "sardština",
//   "snd": "sindhština",
//   "sme": "severní sámština",
//   "sag": "sangština",
//   "sin": "sinhálština",
//   "slo": "slovenština",
//   "slk": "slovenština",
//   "slv": "slovinština",
//   "sl": "slovinština",
//   "smo": "samojština",
//   "sna": "šonština",
//   "som": "somálština",
//   "alb": "albánština",
//   "sqi": "albánština",
//   "scc": "srbština",
//   "srp": "srbština",
//   "ssw": "svazijština",
//   "sot": "sotština",
//   "sun": "sundština",
//   "swe": "švédština",
//   "swa": "svahilština",
//   "tam": "tamilština",
//   "tel": "telugština",
//   "tgk": "tádžičtina",
//   "tha": "thajština",
//   "tir": "tigriňňa",
//   "tuk": "turkmenština",
//   "tgl": "tagalština",
//   "tsn": "čwanština",
//   "ton": "tonžština",
//   "tur": "turečtina",
//   "tso": "tsonga",
//   "tat": "tatarština",
//   "twi": "ťwiština",
//   "tah": "tahitština",
//   "uig": "ujgurština",
//   "ukr": "ukrajinština",
//   "urd": "urdština",
//   "uzb": "uzbečtina",
//   "ven": "luvendština",
//   "vie": "vietnamština",
//   "vol": "volapük",
//   "wln": "valonština",
//   "wol": "volofština",
//   "xho": "xhoština",
//   "yid": "jidiš",
//   "yor": "jorubština",
//   "zha": "čuangština",
//   "chi": "čínština",
//   "zho": "čínština",
//   "zul": "zulština",
//   "grc": "starořečtina",
//   "zxx": "žádný lingvistický obsah",
//   "tai": "thajské jazyky",
//   "und": "neurčený jazyk",
//   "sla": "slovanské jazyky",
//   "mul": "směs více jazyků",
//   "inc": "indické jazyky",
//   "akk": "akkadština",
//   "arc": "aramejština",
//   "rom": "romština",
//   "wen": "lužickosrbské jazyky",
//   "egy": "egyptština",
//   "sux": "sumerština",
//   "frm": "střední francouzština",
//   "syr": "syrština",
//   "fro": "starofrancouzština",
//   "cop": "koptština",
//   "mis": "jazyky bez kódu",
//   "ine": "indoevropské jazyky",
//   "dum": "střední nizozemština",
//   "hit": "chetitština",
//   "ira": "íránské jazyky",
//   "haw": "havajština",
//   "csb": "kašubština"
// };


// changeCurrentRecordByPid(pid: string): void {
//   if (index >= 0 && index < this.solrDataForTable.length) {
//     this.currentRecordIndex = index;
//     this.currentSolrRecord = this.solrResults[this.currentRecordIndex];
//   }
// }
