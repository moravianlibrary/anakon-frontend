import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, combineLatest, forkJoin, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ActiveFilter } from '../models/kramerius-active-filter.model';
import { KrameriusLibrary } from '../models/kramerius-library.model';
import { KrameriusGroup, KrameriusQuery, KrameriusRule, RuleDefinition } from '../models/kramerius-query.model';
import { ApiKrameriusService } from './api-kramerius.service';
import { LocalStorage } from '../utils/local-storage.service';
import { KrameriusTranslateService } from './kramerius-translate.service';
import { StructuredDropdownItem } from '../models/structured-dropdown-group.model';

@Injectable({
  providedIn: 'root',
})
export class KrameriusSearchService {

  versionToFilter = '7';

  allLoadedLibraries: KrameriusLibrary[] = [];
  selectedLibrariesData: KrameriusLibrary[] = [];


  librariesSelectionChangedSubject = new Subject<void>();
  librariesSelectionChanged$ = this.librariesSelectionChangedSubject.asObservable();

  allLibrariesLoadedSubject = new Subject<void>();
  allLibrariesLoaded$ = this.allLibrariesLoadedSubject.asObservable();

  private allLibrariesDataLoadedSubject = new Subject<void>();
  allLibrariesDataLoaded$ = this.allLibrariesDataLoadedSubject.asObservable();

  additionalColumnsFilterName: string = '';
  additionalRowsFilterName: string = '';
  additionalColumns: string[] = [];
  additionalColumn: string = '';
  additionalColumnsValueList: string[] = [];
  activeFilters: ActiveFilter[] = [];
  activeCustomFilters: string[] = [];

  doubleAggsLibrary: KrameriusLibrary;

  fYearFrom: string | null = null;
  fYearTo: string | null = null;

  showRecordsTable: boolean = false;
  selectedLibrary: any;
  recordsTableAdditionalFilter: ActiveFilter;
  recordsTableSortingColumn: string = '';
  sortOrder: 'asc' | 'desc' | undefined;
  tableRecordsLoading: boolean = false;
  tableRecordsAndToolsLoading: boolean = false;

  solrDataForTable: any[] = [];
  solrResults: any[] = [];
  solrFamilyResults: any[] = [];

  page: number = 1;
  itemsPerPage: number = 50;
  resultsCount: number = 0;

  currentRecordIndex: number = 0;
  currentSolrRecord: any = undefined;
  currentRecordPid: string = '';

  lastFormattedFilters: any[] = [];

  visibleView: 'search' | 'aggs' | 'results' = 'search';

  krameriusIndexesName: string = 'Indexy krameriů';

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
    id: 'new-query',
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

  allKeys: string[] = [
    'root.model',
    'model',
    'licenses.facet',
    'licenses',
    'licenses_of_ancestors',
    'contains_licenses',
    'ds.img_full.mime',
    'accessibility',
    'page.type',
    'datum'
  ];

  recordsTableColumns: string[] = [
    'pid',
    'root.title',
    'title.search',
    'date.str',
    'model',
    'url'
  ];

  constructor(
    private http: HttpClient,
    public apiKramerius: ApiKrameriusService,
    private krTranslate: KrameriusTranslateService) { }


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

  saveLibraryDialogSelection(libraryDialogSelectedLibrariesCopy: any[]) {
    this.selectedLibrariesData = [...libraryDialogSelectedLibrariesCopy];

    const selectedLibraryCodes = this.selectedLibrariesData.map(library => library.code).join(',');
    LocalStorage.setStringProperty('selectedLibraryCodes', selectedLibraryCodes);
    this.query.librariesCodes = this.selectedLibrariesData.map(library => library.code);

    this.librariesSelectionChangedSubject.next();

  }

  /** Z veřejného KrameriusQuery udělá Solr‑ready variantu. */
  private buildSolrFilterStrings(src: KrameriusQuery): string[] {

    /** Překlad jednoho pravidla na Solr řetězec. */
    const toFq = (r: KrameriusRule): string | null => {

      const def = this.krTranslate.getDefinition(r.key);
      if (!def) { return null; }

      /* pole, ve kterém se bude hledat */
      let field = def.code || def.title;
      if (field.includes(', ')) {                     // více kódů
        const parts = field.split(/,\s*/);
        const withSearch = parts.find((p: any) => p.includes('.search'));
        const withFacet = parts.find((p: any) => p.includes('.facet'));
        field = withSearch ?? withFacet ?? parts[0];
      }

      /* hodnota (už přeložená, pokud bylo třeba) */
      let value = r.value as string | number | boolean | null;

      if (typeof value === 'string' && value !== '') {
        const opt = def.staticOptions?.flatMap((g: any) => g.groupItems)
          .find((i: any) => i.groupItemTitle === value);
        if (opt && opt.groupItemCode) { value = opt.groupItemCode; }
      }

      /* toggle bez hodnoty = existence / ne‑existence */
      if (def.inputType === 'toggle' && (value === null || value === '')) {
        const existsQ = `(${field}:*)`;
        return r.comparison === 'equals' ? existsQ : `-*:* AND -${existsQ}`;
      }

      const safeVal = typeof value === 'string'
        ? `"${this.escapeSolrQuery(value)}"`
        : value;

      const op = r.comparison === 'equals' ? '' : '-';
      return `${op}${field}:${safeVal}`;
    };

    /** Rekurzivně poskládá group‑tree. */
    const evalGroup = (g: KrameriusGroup): string | null => {
      const parts = g.rules
        .map(toFq)
        .filter(Boolean) as string[];

      if (!parts.length) { return null; }
      if (parts.length === 1) { return parts[0]; }

      const joiner = ` ${g.operator ?? 'AND'} `;
      return `(${parts.join(joiner)})`;
    };

    const groupFilters = src.groups
      .map(evalGroup)
      .filter(Boolean) as string[];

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

    console.log(fqs);


    /* 3. Scénář  A  – více knihoven (rows = Indexy krameriů) */
    if (!this.query.libraryCode) {

      this.visibleView = 'aggs';
      this.additionalColumnsFilterName = colsFacet;
      this.additionalRowsFilterName = rowsFacet || this.krameriusIndexesName;

      /* iterace přes vybrané knihovny zůstává, pouze se předá nové ˙fqs˙ */
      this.selectedLibrariesData.forEach(lib => {
        lib.loadingAggs = true;

        this.apiKramerius
          .searchLibraryAgg(lib.url,
            fqs,
            colsFacet)
          .subscribe({
            next: res => {
              lib.pageCount = res.total;
              lib.aggregations = res.aggs;
              lib.loadingAggs = false;
              this.pushColumnKeys(res.aggs[this.additionalColumnsFilterName]);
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

    /* 4. Scénář  B  – jediný index, ale rows/sloupce vyplněny → 2D agregace */
    if (this.query.rows || this.query.columns) {

      const lib = this.allLoadedLibraries
        .find(l => l.code === this.query.libraryCode);
      if (!lib) { return; }

      this.visibleView = 'aggs';
      this.selectedLibrary = lib;
      lib.loadingAggs = true;

      this.apiKramerius
        .searchDoubleAgg(lib.url,
          fqs,
          rowsFacet,
          colsFacet)
        .subscribe({
          next: res => {
            lib.aggregations = res;
            lib.loadingAggs = false;
            /* columns/rows keys si z res. vybereš podobně jako dřív */
          },
          error: () => lib.loadingAggs = false
        });

      return;
    }

    /* 5. Scénář  C  – jediný index, bez rows/sloupců → zobrazit záznamy */
    this.visibleView = 'results';
    this.selectedLibrary = this.allLoadedLibraries
      .find(l => l.code === this.query.libraryCode)!;
    this.recordsTableAdditionalFilter = undefined!;
    this.page = 1;
    this.sortOrder = undefined;
    this.recordsTableSortingColumn = '';

    this.startSearchTableRecords();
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


  updateLibrariesDataSearch(): void {
    this.selectedLibrariesData.forEach(library => {
      library.loadingAggs = false;
      this.searchLibraryData(library.url, this.additionalColumnsFilterName, this.additionalColumns).subscribe((result) => {
        library.pageCount = result.totalCount;
        library.aggregations = result.aggregations;
        library.loadingAggs = false;

        const newKeys = Object.keys(result.aggregations[this.additionalColumnsFilterName] || {});
        newKeys.forEach(key => {
          if (!this.additionalColumnsValueList.includes(key)) {
            this.additionalColumnsValueList.push(key);
          }
        });

        this.checkIfAllLibrariesDataLoaded();
      });
    });
  }

  checkIfAllLibrariesDataLoaded() {
    const allLoaded = this.selectedLibrariesData.every((library) => !library.loadingAggs);

    if (allLoaded) {
      this.allLibrariesDataLoadedSubject.next();
    }
  }

  toggleFilter(filterName: string, filterValue: string): void {
    const index = this.activeFilters.findIndex(
      filter => filter.filterName === filterName && filter.filterValue === filterValue
    );

    if (index === -1) {
      this.activeFilters.push({ filterName, filterValue });
    } else {
      this.activeFilters.splice(index, 1);
    }

    this.searchQuery();
  }

  toggleCustomFilter(customFilter: string): void {
    const index = this.activeCustomFilters.findIndex(
      filter => filter === customFilter
    );
    if (index === -1) {
      this.activeCustomFilters.push(customFilter);
    }
    else {
      this.activeCustomFilters.splice(index, 1);
    }
    this.searchQuery();
  }

  removeAllFilters() {
    this.activeFilters = [];
    this.activeCustomFilters = [];
    this.searchQuery();
  }

  dateRangeChanged(event: { from: number | null; to: number | null; }, activeFilter: string): void {
    this.fYearFrom = event.from !== null ? event.from.toString() : null;
    this.fYearTo = event.to !== null ? event.to.toString() : null;

    const index = this.activeFilters.findIndex(filter => filter.filterName === activeFilter);
    if (event.from !== null || event.to !== null) {
      if (index === -1) {
        this.activeFilters.push({ filterName: activeFilter, filterValue: `${event.from || '*'} TO ${event.to || '*'}` });
      } else {
        this.activeFilters[index].filterValue = `${event.from || '*'} TO ${event.to || '*'}`;
      }
    } else if (index > -1) {
      this.activeFilters.splice(index, 1);
    }

    this.searchQuery();
  }

  addColumns(filterName: string): void {
    if (filterName !== this.additionalColumnsFilterName) {
      this.additionalColumnsFilterName = filterName;
      this.additionalColumnsValueList = [];
    }
    this.searchQuery();
  }

  addRows(filterName: string): void {
    if (filterName !== this.additionalRowsFilterName) {
      this.additionalRowsFilterName = filterName;
      this.additionalColumnsValueList = [];
    }
    this.searchQuery();
  }

  getFilters(url: string): Observable<any> {
    const params = new HttpParams()
      .set('q', '*:*')
      .set('rows', '0')
      .set('facet', 'true')
      .set('facet.mincount', '1')
      .append('facet.field', 'root.model')
      .append('facet.field', 'model')
      .append('facet.field', 'licenses.facet')
      .append('facet.field', 'licenses')
      .append('facet.field', 'contains_licenses')
      .append('facet.field', 'licenses_of_ancestors')
      .append('facet.field', 'ds.img_full.mime')
      .append('facet.field', 'accessibility')
      .append('facet.field', 'page.type');

    return this.apiKramerius.getFilters(url, params).pipe(
      map((response) => {
        const facetFields = response.facet_counts?.facet_fields || {};
        return {
          rootModel: this.parseFacet(facetFields['root.model']),
          model: this.parseFacet(facetFields['model']),
          licensesFacet: this.parseFacet(facetFields['licenses.facet']),
          licenses: this.parseFacet(facetFields['licenses']),
          licensesContains: this.parseFacet(facetFields['contains_licenses']),
          licensesOfAncestor: this.parseFacet(facetFields['licenses_of_ancestors']),
          dsImgFullMime: this.parseFacet(facetFields['ds.img_full.mime']),
          accessibility: this.parseFacet(facetFields['accessibility']),
          pageType: this.parseFacet(facetFields['page.type'])
        };
      }),
      catchError(() => {
        console.error(`Chyba při načítání filtrů z ${url}`);
        return of({ rootModel: [], model: [], licensesFacet: [], licenses: [], licensesContains: [], licensesOfAncestor: [], dsImgFullMime: [], accessibility: [], pageType: [] });
      })
    );
  }

  private parseFacet(facetData: any[]): string[] {
    if (!facetData || !Array.isArray(facetData)) {
      return [];
    }

    const result: string[] = [];
    for (let i = 0; i < facetData.length; i += 2) {
      result.push(facetData[i]);
    }

    return result;
  }

  searchLibraryData(
    url: string,
    additionalColumnsFilterName: string,
    additionalColumns: string[]
  ): Observable<{ totalCount: number, aggregations: { [key: string]: { [value: string]: number } } }> {

    const fqFilters = this.activeFilters
      .filter(filter => filter.filterName !== 'year')
      .map(filter => `${filter.filterName}:${filter.filterValue}`)
      .concat(this.activeCustomFilters);

    if (this.fYearFrom !== null || this.fYearTo !== null) {
      const yearFilterParts = [];
      if (this.fYearFrom !== null) {
        yearFilterParts.push(`date_range_end.year:[${this.fYearFrom} TO *]`);
      }
      if (this.fYearTo !== null) {
        yearFilterParts.push(`date_range_start.year:[* TO ${this.fYearTo}]`);
      }
      fqFilters.push(`(${yearFilterParts.join(' AND ')})`);
    }

    let params = new HttpParams()
      .set('q', '*:*')
      .set('rows', '0')
      .set('facet', 'true')
      .set('facet.mincount', '1');

    if (additionalColumnsFilterName !== '') {
      params = params.append('facet.field', additionalColumnsFilterName);
    }

    fqFilters.forEach(filter => {
      params = params.append('fq', filter);
    });


    return this.http.get<any>(`${url}/search/api/client/v7.0/search`, { params }).pipe(
      map(response => {
        const totalCount = response.response.numFound || 0;
        const aggregations: { [key: string]: { [value: string]: number } } = {};
        const facetFields = response.facet_counts?.facet_fields || {};


        const facetData = facetFields[this.additionalColumnsFilterName] || [];
        aggregations[this.additionalColumnsFilterName] = this.parseFacetWithCounts(facetData);


        return { totalCount, aggregations };
      }),
      catchError(() => {
        console.error(`Chyba při načítání dat z ${url}`);
        return of({ totalCount: 0, aggregations: {} });
      })
    );
  }

  private parseFacetWithCounts(facetData: any[]): { [value: string]: number } {
    if (!facetData || !Array.isArray(facetData)) {
      return {};
    }

    const result: { [value: string]: number } = {};
    for (let i = 0; i < facetData.length; i += 2) {
      result[facetData[i]] = facetData[i + 1] || 0;
    }

    return result;
  }
  /** Přidá nové facet‑klíče do krameriusService.additionalColumnsValueList
   *  (používá se po příjmu agregací). */
  private pushColumnKeys(src: Record<string, number> | undefined): void {
    if (!src) { return; }
    Object.keys(src).forEach(k => {
      if (!this.additionalColumnsValueList.includes(k)) {
        this.additionalColumnsValueList.push(k);
      }
    });
    /* volitelně držet pořádek podle abecedy: */
    this.additionalColumnsValueList.sort((a, b) => a.localeCompare(b, 'cs'));
  }


  /** Převede „Title“ → facet‑field code (stejná logika jako u pravidel). */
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

    this.showRecordsTable = false;
    this.tableRecordsAndToolsLoading = true;

    let filters: ActiveFilter[] = [];

    this.lastFormattedFilters = filters
      .filter(filter => filter.filterName !== 'year')
      .map(filter => `${filter.filterName}:${filter.filterValue}`).concat(this.activeCustomFilters);

    const fqs = this.buildSolrFilterStrings(this.query);          // ← už existuje
    if (this.recordsTableAdditionalFilter && // doplnění sloupce
      this.recordsTableAdditionalFilter.filterName !== 'Celkem') {
      const fld = this.escapeSolrQuery(
        this.recordsTableAdditionalFilter.filterName);
      const val = this.escapeSolrQuery(
        this.recordsTableAdditionalFilter.filterValue);
      fqs.push(`${fld}:${val}`);
    }

    this.apiKramerius
      .searchResults(this.selectedLibrary.url,
        fqs,
        this.recordsTableSortingColumn,
        this.sortOrder,
        this.itemsPerPage,
        this.page - 1)
      .subscribe({
        next: (response: any) => {

          this.solrDataForTable = response.docs.map((doc: any) => {
            const baseUrl = `https://dk.kramerius.org/${this.selectedLibrary.code}/`;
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
          this.tableRecordsAndToolsLoading = false;
          this.showRecordsTable = true;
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

  searchTableRecords(libraryUrl: string, filters: string[]): Observable<any> {
    let params = new HttpParams()
      .set('q', '*:*')
      .set('rows', this.itemsPerPage)
      .set('start', this.searchTableRecordsFrom());

    if (this.fYearFrom !== null || this.fYearTo !== null) {
      const yearFilterParts = [];
      if (this.fYearFrom !== null) {
        yearFilterParts.push(`date_range_end.year:[${this.fYearFrom} TO *]`);
      }
      if (this.fYearTo !== null) {
        yearFilterParts.push(`date_range_start.year:[* TO ${this.fYearTo}]`);
      }
      filters.push(`(${yearFilterParts.join(' AND ')})`);
    }


    filters.forEach(filter => {
      params = params.append('fq', filter);
    });

    if (this.recordsTableSortingColumn && this.sortOrder) {
      const sortString = `${this.recordsTableSortingColumn} ${this.sortOrder}`;
      params = params.set('sort', sortString);
    }

    return this.http.get<any>(`${libraryUrl}/search/api/client/v7.0/search`, { params }).pipe(
      map(response => response.response),
      catchError((error) => {
        console.error('Chyba při vyhledávání výsledků:', error);
        return of({ docs: [] });
      })
    );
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
            const baseUrl = `https://dk.kramerius.org/${this.selectedLibrary.code}/`;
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
          if (type === 'solr') {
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
    const baseUrl = this.selectedLibrary.url;

    const urlMap: any = {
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
    if (!this.selectedLibrary || !this.selectedLibrary.url) {
      console.error('Library URL není definováno');
      return of({ docs: [] });
    }

    const libraryUrl = this.selectedLibrary.url;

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



  private readonly LANGUAGE_LABELS: Record<string, string> = {
    "aar": "afarština",
    "abk": "abcházština",
    "ave": "avestánština",
    "afr": "afrikánština",
    "aka": "akanština",
    "amh": "amharština",
    "arg": "aragonština",
    "ara": "arabština",
    "asm": "ásámština",
    "ava": "avarština",
    "aym": "ajmarština",
    "aze": "ázerbájdžánština",
    "bak": "baškirština",
    "bel": "běloruština",
    "bul": "bulharština",
    "bih": "bihárština",
    "bis": "bislamština",
    "bam": "bambarština",
    "ben": "bengálština",
    "tib": "tibetština",
    "bod": "tibetština",
    "bre": "bretonština",
    "bos": "bosenština",
    "cat": "katalánština",
    "che": "čečenština",
    "cha": "chamorro",
    "cos": "korsičtina",
    "cre": "kríjština",
    "cze": "čeština",
    "ces": "čeština",
    "chu": "staroslověnština",
    "chv": "čuvaština",
    "wel": "velština",
    "cym": "velština",
    "dan": "dánština",
    "ger": "němčina",
    "deu": "němčina",
    "div": "divehi",
    "dzo": "dzongkha",
    "ewe": "eveština",
    "gre": "řečtina",
    "ell": "řečtina",
    "eng": "angličtina",
    "epo": "esperanto",
    "spa": "španělština",
    "est": "estonština",
    "baq": "baskičtina",
    "eus": "baskičtina",
    "per": "perština",
    "fas": "perština",
    "ful": "fulbština",
    "fin": "finština",
    "fij": "fidžijština",
    "fao": "faerština",
    "fre": "francouzština",
    "fra": "francouzština",
    "fry": "západofríština",
    "gle": "irština",
    "gla": "skotská gaelština",
    "glg": "galicijština",
    "grn": "guaraní",
    "guj": "gudžarátština",
    "glv": "manština",
    "hau": "hauština",
    "heb": "hebrejština",
    "hin": "hindština",
    "hmo": "hiri motu",
    "scr": "chorvatština",
    "hrv": "chorvatština",
    "hat": "haitština",
    "hun": "maďarština",
    "arm": "arménština",
    "hye": "arménština",
    "her": "hererština",
    "ina": "interlingua",
    "ind": "indonéština",
    "ile": "interlingue",
    "ibo": "igbo",
    "iii": "yi",
    "ipk": "inupiaq",
    "ido": "ido",
    "ice": "islandština",
    "isl": "islandština",
    "ita": "italština",
    "iku": "inuitština",
    "jpn": "japonština",
    "jav": "javánština",
    "geo": "gruzínština",
    "kat": "gruzínština",
    "kon": "konžština",
    "kik": "kikujština",
    "kua": "kuanyama",
    "kaz": "kazaština",
    "kal": "grónština",
    "khm": "khmerština",
    "kan": "kannadština",
    "kor": "korejština",
    "kau": "kanurijština",
    "kas": "kašmírština",
    "kur": "kurdština",
    "kom": "komijština",
    "cor": "kornština",
    "kir": "kyrgyzština",
    "lat": "latina",
    "ltz": "lucemburština",
    "lug": "gandština",
    "lim": "limburština",
    "lin": "ngalština",
    "lao": "laoština",
    "lit": "litevština",
    "lub": "lubština",
    "lav": "lotyština",
    "mlg": "malgaština",
    "mah": "maršálština",
    "mao": "maorština",
    "mri": "maorština",
    "mac": "makedonština",
    "mkd": "makedonština",
    "mal": "malajámština",
    "mon": "mongolština",
    "mol": "moldavština",
    "mar": "maráthština",
    "may": "malajština",
    "msa": "malajština",
    "mlt": "maltština",
    "bur": "barmština",
    "mya": "barmština",
    "nau": "nauruština",
    "nob": "bokmål",
    "nde": "severní ndebelština",
    "nep": "nepálština",
    "ndo": "ndonga",
    "dut": "nizozemština",
    "nld": "nizozemština",
    "nno": "nynorsk",
    "nor": "norština",
    "nbl": "jižní ndebelština",
    "nav": "navažština",
    "nya": "čičevština",
    "oci": "okcitánština",
    "oji": "odžibvejština",
    "orm": "oromština",
    "ori": "urijština",
    "oss": "osetština",
    "pan": "paňdžábština",
    "pli": "páli",
    "pol": "polština",
    "pus": "paštština",
    "por": "portugalština",
    "que": "kečuánština",
    "roh": "rétorománština",
    "run": "kirundština",
    "rum": "rumunština",
    "ron": "rumunština",
    "rus": "ruština",
    "kin": "rwandština",
    "san": "sanskrt",
    "srd": "sardština",
    "snd": "sindhština",
    "sme": "severní sámština",
    "sag": "sangština",
    "sin": "sinhálština",
    "slo": "slovenština",
    "slk": "slovenština",
    "slv": "slovinština",
    "sl": "slovinština",
    "smo": "samojština",
    "sna": "šonština",
    "som": "somálština",
    "alb": "albánština",
    "sqi": "albánština",
    "scc": "srbština",
    "srp": "srbština",
    "ssw": "svazijština",
    "sot": "sotština",
    "sun": "sundština",
    "swe": "švédština",
    "swa": "svahilština",
    "tam": "tamilština",
    "tel": "telugština",
    "tgk": "tádžičtina",
    "tha": "thajština",
    "tir": "tigriňňa",
    "tuk": "turkmenština",
    "tgl": "tagalština",
    "tsn": "čwanština",
    "ton": "tonžština",
    "tur": "turečtina",
    "tso": "tsonga",
    "tat": "tatarština",
    "twi": "ťwiština",
    "tah": "tahitština",
    "uig": "ujgurština",
    "ukr": "ukrajinština",
    "urd": "urdština",
    "uzb": "uzbečtina",
    "ven": "luvendština",
    "vie": "vietnamština",
    "vol": "volapük",
    "wln": "valonština",
    "wol": "volofština",
    "xho": "xhoština",
    "yid": "jidiš",
    "yor": "jorubština",
    "zha": "čuangština",
    "chi": "čínština",
    "zho": "čínština",
    "zul": "zulština",
    "grc": "starořečtina",
    "zxx": "žádný lingvistický obsah",
    "tai": "thajské jazyky",
    "und": "neurčený jazyk",
    "sla": "slovanské jazyky",
    "mul": "směs více jazyků",
    "inc": "indické jazyky",
    "akk": "akkadština",
    "arc": "aramejština",
    "rom": "romština",
    "wen": "lužickosrbské jazyky",
    "egy": "egyptština",
    "sux": "sumerština",
    "frm": "střední francouzština",
    "syr": "syrština",
    "fro": "starofrancouzština",
    "cop": "koptština",
    "mis": "jazyky bez kódu",
    "ine": "indoevropské jazyky",
    "dum": "střední nizozemština",
    "hit": "chetitština",
    "ira": "íránské jazyky",
    "haw": "havajština",
    "csb": "kašubština"
  };


  // changeCurrentRecordByPid(pid: string): void {
  //   if (index >= 0 && index < this.solrDataForTable.length) {
  //     this.currentRecordIndex = index;
  //     this.currentSolrRecord = this.solrResults[this.currentRecordIndex];
  //   }
  // }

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



  escapeSolrQuery(value: string): string {
    return value.replace(/([+\-!():^[\]{}~?"\\])/g, '\\$1').replace(/ /g, '\\ ');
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
}
