import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, combineLatest, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ActiveFilter } from '../models/kramerius-active-filter.model';
import { KrameriusLibrary } from '../models/kramerius-library.model';
import { KrameriusQuery } from '../models/kramerius-query.model';
import { ApiKrameriusService } from './api-kramerius.service';

@Injectable({
  providedIn: 'root',
})
export class KrameriusSearchService {

  allLoadedLibraries: KrameriusLibrary[] = [];
  chosenLibrariesData: KrameriusLibrary[] = [];

  private allLibrariesDataLoadedSubject = new Subject<void>();
  allLibrariesDataLoaded$ = this.allLibrariesDataLoadedSubject.asObservable();

  additionalColumnsFilterName: string = '';
  additionalColumns: string[] = [];
  additionalColumn: string = '';
  additionalColumnsValueList: string[] = [];
  activeFilters: ActiveFilter[] = [];
  activeCustomFilters: string[] = [];

  fYearFrom: string | null = null;
  fYearTo: string | null = null;

  showRecordsTable: boolean = false;
  chosenLibrary: any;
  recordsTableAdditionalFilter: ActiveFilter;
  recordsTableSortingColumn: string = '';
  sortOrder: 'asc' | 'desc' | undefined;
  tableRecordsLoading: boolean = false;
  tableRecordsAndToolsLoading: boolean = false;

  private metadataCache: { [pid: string]: { [type: string]: any } } = {};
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

  query: KrameriusQuery = {
    id: 'new-kr-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    libraries: [],
    tableFields: [],
    modifiedAfterSearch: false
  };

  searchedQuery = {
    id: 'new-query',
    created: '',
    lastModified: '',
    label: '',
    groups: [],
    operator: undefined,
    libraries: [],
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

  allFieldTypes: Record<string, string> = {
    "_version_": "long",
    "indexer_version": "int",
    "full_indexation_in_progress": "boolean",
    "pid": "string",
    "model": "string",
    "created": "date",
    "modified": "date",
    "indexed": "date",
    "keywords.search": "text_fgs",
    "keywords.facet": "string",
    "geographic_names.search": "text_fgs",
    "geographic_names.facet": "string",
    "genres.search": "text_fgs",
    "genres.facet": "string",
    "publishers.search": "text_fgs",
    "publishers.facet": "string",
    "publication_places.search": "text_fgs",
    "publication_places.facet": "string",
    "authors": "string",
    "authors.search": "text_fgs",
    "authors.facet": "string",
    "title.search": "text_fgs",
    "title.sort": "string",
    "titles.search": "text_fgs",
    "root.pid": "string",
    "root.model": "string",
    "root.title": "string",
    "root.title.sort": "string",
    "own_parent.pid": "string",
    "own_parent.model": "string",
    "own_parent.title": "string",
    "own_pid_path": "string",
    "own_model_path": "string",
    "rels_ext_index.sort": "int",
    "foster_parents.pids": "string",
    "in_collections": "string",
    "in_collections.direct": "string",
    "level": "int",
    "pid_paths": "string",
    "date.min": "date",
    "date.max": "date",
    "date_range_start.year": "int",
    "date_range_start.month": "int",
    "date_range_start.day": "int",
    "date_range_end.year": "int",
    "date_range_end.month": "int",
    "date_range_end.day": "int",
    "date.str": "string",
    "part.name": "string",
    "part.number.str": "string",
    "part.number.sort": "int",
    "issue.type.sort": "int",
    "issue.type.code": "string",
    "page.type": "string",
    "page.number": "string",
    "page.index": "int",
    "page.placement": "string",
    "track.length": "int",
    "id_urnnbn": "string",
    "id_ccnb": "string",
    "id_uuid": "string",
    "id_oclc": "string",
    "id_sysno": "string",
    "id_barcode": "string",
    "id_isbn": "string",
    "id_issn": "string",
    "id_ismn": "string",
    "id_other": "string",
    "count_page": "int",
    "count_track": "int",
    "coords.bbox": "bbox",
    "coords.bbox.center": "location_rpt",
    "coords.bbox.corner_sw": "location_rpt",
    "coords.bbox.corner_ne": "location_rpt",
    "languages.facet": "string",
    "physical_locations.facet": "string",
    "shelf_locators": "string",
    "accessibility": "string",
    "has_tiles": "boolean",
    "ds.img_full.mime": "string",
    "collection.desc": "string",
    "collection.is_standalone": "boolean",
    "mdt": "string",
    "ddt": "string",
    "donator": "string",
    "text_ocr": "text_general_not_lemmatized",
    "licenses": "string",
    "contains_licenses": "string",
    "licenses_of_ancestors": "string",
    "licenses.facet": "string"
  };


  recordsTableColumns: string[] = [
    'pid',
    'root.title',
    'title.search',
    'date.str',
    'model',
    'url'
  ];

  constructor(private http: HttpClient, public apiKramerius: ApiKrameriusService) { }

  getLibraries(): Observable<any[]> {
    return this.apiKramerius.getLibraries().pipe(
      map((libraries: any[]) =>
        libraries.filter(
          (library) =>
            library.version && library.version.split('.')[0] === '7'
        )
      )
    );
  }

  searchQuery(): void {
    this.chosenLibrariesData.forEach(library => {
      library.loading = true;

      const query = this.query;
      const sortField = this.recordsTableSortingColumn;
      const sortOrder = this.sortOrder || 'asc';
      const rows = 0;
      const start = 0;

      this.apiKramerius.search(library.url, query, sortField, sortOrder, rows, start).subscribe({
        next: (response: any) => {
          const facetFields = response.facet_counts?.facet_fields || {};
          const facetData = facetFields[this.additionalColumnsFilterName] || [];

          library.aggregations = {
            [this.additionalColumnsFilterName]: this.parseFacetWithCounts(facetData)
          };

          const totalCount = response.response?.numFound || 0;
          library.pageCount = totalCount;
          library.loading = false;

          const newKeys = Object.keys(library.aggregations[this.additionalColumnsFilterName] || {});
          newKeys.forEach(key => {
            if (!this.additionalColumnsValueList.includes(key)) {
              this.additionalColumnsValueList.push(key);
            }
          });

          this.checkIfAllLibrariesDataLoaded();
        },
        error: () => {
          library.loading = false;
          console.error(`Chyba při načítání agregací z ${library.url}`);
          this.checkIfAllLibrariesDataLoaded();
        }
      });
    });
  }


  updateLibrariesDataSearch(): void {
    this.chosenLibrariesData.forEach(library => {
      library.loading = true;
      this.searchLibraryData(library.url, this.additionalColumnsFilterName, this.additionalColumns).subscribe((result) => {
        library.pageCount = result.totalCount;
        library.aggregations = result.aggregations;
        library.loading = false;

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
    const allLoaded = this.chosenLibrariesData.every((library) => !library.loading);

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

    this.updateLibrariesDataSearch();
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
    this.updateLibrariesDataSearch();
  }

  removeAllFilters() {
    this.activeFilters = [];
    this.activeCustomFilters = [];
    this.updateLibrariesDataSearch();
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

    this.updateLibrariesDataSearch();
  }

  addColumns(filterName: string): void {
    if (filterName !== this.additionalColumnsFilterName) {
      this.additionalColumnsFilterName = filterName;
      this.additionalColumnsValueList = [];
    }
    this.updateLibrariesDataSearch();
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

    if (this.recordsTableAdditionalFilter.filterName !== 'Celkem') {
      filters = [...this.activeFilters, this.recordsTableAdditionalFilter];
    }
    else {
      filters = [...this.activeFilters];
    }


    this.lastFormattedFilters = filters
      .filter(filter => filter.filterName !== 'year')
      .map(filter => `${filter.filterName}:${filter.filterValue}`).concat(this.activeCustomFilters);

    this.searchTableRecords(this.chosenLibrary.url, this.lastFormattedFilters).subscribe({
      next: (response: any) => {

        this.solrDataForTable = response.docs.map((doc: any) => {
          const baseUrl = `https://dk.kramerius.org/${this.chosenLibrary.code}/`;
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
    if (type !== 'potomci') {
      if (this.metadataCache[pid]?.[type]) {
        return of(this.metadataCache[pid][type]);
      }

      if (type === 'image') {
        const imageUrl = `${baseUrl}/search/api/client/v7.0/items/${pid}/image`;

        return this.http.get(imageUrl, { responseType: 'blob' }).pipe(
          map(blob => {
            const objectUrl = URL.createObjectURL(blob);
            this.saveRecordMetadata(pid, type, objectUrl);
            return objectUrl;
          }),
          catchError((error) => {
            this.saveRecordMetadata(pid, type, null);
            return throwError(() => error);
          })
        );
      }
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
            const baseUrl = `https://dk.kramerius.org/${this.chosenLibrary.code}/`;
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
        this.saveRecordMetadata(pid, type, responseModified);
        return responseModified;
      }),
      catchError((error) => {
        this.saveRecordMetadata(pid, type, null);
        return throwError(() => error);
      })
    );
  }

  getViewUrl(type: string, pid: string): string {
    const baseUrl = this.chosenLibrary.url;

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


  saveRecordMetadata(pid: string, type: string, data: any): void {
    if (!this.metadataCache[pid]) {
      this.metadataCache[pid] = {};
    }
    this.metadataCache[pid][type] = data;
  }

  getRecordByPid(pid: string): Observable<any> {
    if (!this.chosenLibrary || !this.chosenLibrary.url) {
      console.error('Library URL není definováno');
      return of({ docs: [] });
    }

    const libraryUrl = this.chosenLibrary.url;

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
