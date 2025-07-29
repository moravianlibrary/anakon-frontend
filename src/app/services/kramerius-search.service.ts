import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, combineLatest, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ActiveFilter } from '../models/kramerius-active-filter.model';
import { KrameriusLibrary } from '../models/kramerius-library.model';
import { KrameriusQuery } from '../models/kramerius-query.model';
import { ApiKrameriusService } from './api-kramerius.service';
import { LocalStorage } from '../utils/local-storage.service';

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

  query: KrameriusQuery = {
    id: 'new-kr-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    libraryCode: '',
    rows: '',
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
    rows: '',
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

  constructor(private http: HttpClient, public apiKramerius: ApiKrameriusService) { }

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

    this.librariesSelectionChangedSubject.next();
    this.searchQuery();
  }

  searchQuery(): void {
    this.visibleView = 'aggs';
    this.selectedLibrariesData.forEach(library => {
      library.loadingAggs = true;

      const query = this.query;
      const sortField = this.recordsTableSortingColumn;
      const sortOrder = this.sortOrder || 'asc';
      const rows = 0;
      const start = 0;

      this.apiKramerius.search(library.url, query, this.additionalColumnsFilterName, sortField, sortOrder, rows, start).subscribe({
        next: (response: any) => {
          const facetFields = response.facet_counts?.facet_fields || {};
          const facetData = facetFields[this.additionalColumnsFilterName] || [];

          library.aggregations = {
            [this.additionalColumnsFilterName]: this.parseFacetWithCounts(facetData)
          };

          const totalCount = response.response?.numFound || 0;
          library.pageCount = totalCount;
          library.loadingAggs = false;

          const newKeys = Object.keys(library.aggregations[this.additionalColumnsFilterName] || {});
          newKeys.forEach(key => {
            if (!this.additionalColumnsValueList.includes(key)) {
              this.additionalColumnsValueList.push(key);
            }
          });

          this.checkIfAllLibrariesDataLoaded();
        },
        error: () => {
          library.loadingAggs = false;
          console.error(`Chyba při načítání agregací z ${library.url}`);
          this.checkIfAllLibrariesDataLoaded();
        }
      });
    });
  }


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

  startSearchTableRecords() {

    this.showRecordsTable = false;
    this.tableRecordsAndToolsLoading = true;

    let filters: ActiveFilter[] = [];

    this.lastFormattedFilters = filters
      .filter(filter => filter.filterName !== 'year')
      .map(filter => `${filter.filterName}:${filter.filterValue}`).concat(this.activeCustomFilters);

    this.apiKramerius.searchResults(this.selectedLibrary.url, this.query, this.recordsTableAdditionalFilter, this.recordsTableSortingColumn, this.sortOrder, this.itemsPerPage, this.page - 1).subscribe({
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

  // changeCurrentRecordByPid(pid: string): void {
  //   if (index >= 0 && index < this.solrDataForTable.length) {
  //     this.currentRecordIndex = index;
  //     this.currentSolrRecord = this.solrResults[this.currentRecordIndex];
  //   }
  // }

  getAutocompleteResults(searchTerm: string, library: KrameriusLibrary, fullCode: string): Observable<string[]> {
    const baseUrl = library.url;
    const field = fullCode;

    const query = `${field}:${searchTerm}*`;


    const params = new HttpParams()
      .set('q', query)
      .set('rows', '40')
      .set('fl', field);

    const isMultivalued = this.apiKramerius.allFieldTypes[field]?.multivalued ?? false;


    return this.http.get<any>(`${baseUrl}/search/api/client/v7.0/search`, { params }).pipe(
      map(response => {
        const docs = response.response.docs || [];
        const results: string[] = [];

        for (const doc of docs) {
          let values: string[] = [];

          if (isMultivalued) {
            values = Array.isArray(doc[field]) ? doc[field] : [];
          } else {
            const singleValue = doc[field];
            if (typeof singleValue === 'string') {
              values = [singleValue];
            }
          }

          for (const result of values) {
            if (result.toLowerCase().startsWith(searchTerm.toLowerCase())) {
              results.push(result);
            }
          }
        }

        return [...new Set(results)];
      }),
      catchError(err => {
        console.error(`Autocomplete selhal pro ${library.code}`, err);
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

}
