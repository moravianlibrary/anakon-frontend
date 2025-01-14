import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ActiveFilter } from '../models/kramerius-active-filter.model';

@Injectable({
  providedIn: 'root',
})
export class KrameriusSearchService {

  altoUrl: string = 'https://api.kramerius.mzk.cz/search/api/client/v7.0/items/uuid:8b2cdd20-79cc-11e4-964c-5ef3fc9bb22f/ocr/alto';
  ocrUrl: string = 'https://api.kramerius.mzk.cz/search/api/client/v7.0/items/uuid:8b2cdd20-79cc-11e4-964c-5ef3fc9bb22f/ocr/text';
  modsUrl: string = 'https://api.kramerius.mzk.cz/search/api/client/v7.0/items/uuid:c6216600-8b8a-11ef-9295-5ef3fc9bb22f/metadata/mods';
  solrUrl: string = 'https://api.ceskadigitalniknihovna.cz/search/api/client/v7.0/search?q=pid:%22uuid:c5e486ca-501b-41f7-a16f-4219446fc208%22';
  infoUrl: string = 'https://api.ceskadigitalniknihovna.cz/search/api/client/v7.0/items/knav/uuid:dc6b009a-e1b4-4917-9778-9ae74ae4bcff/info';
  imageUrl: string = 'https://api.kramerius.mzk.cz/search/api/client/v7.0/items/uuid:8b2cdd20-79cc-11e4-964c-5ef3fc9bb22f/image';

  registrURL: string = 'https://api.registr.digitalniknihovna.cz/api/libraries';
  allLoadedLibraries: any[] = [];
  libraries: any[] = [];

  fYearFrom: string | null = null;
  fYearTo: string | null = null;

  additionalColumns: { [key: string]: string[] } = {};
  activeFilters: ActiveFilter[] = [];
  activeCustomFilters: string[] = [];

  private allDataLoadedSubject = new Subject<void>();
  allDataLoaded$ = this.allDataLoadedSubject.asObservable();

  recordsTableData: { [key: string]: string }[] = [];
  recordsTableColumns: string[] = [];

  private showLibraryResultsSubject = new BehaviorSubject<boolean>(false);
  showLibraryResults$ = this.showLibraryResultsSubject.asObservable();
  resultsLibrary: any;
  resultsAdditionalFilter: ActiveFilter;
  libraryUrl!: string;
  private metadataCache: { [pid: string]: { [type: string]: any } } = {};
  results: any[] = [];
  result: any;
  solrResults: any[] = [];
  solrFamilyResults: any[] = [];

  page: number = 0;
  itemsPerPage: number = 50;
  resultsCount: number = 50;
  currentIndex: number = 0;

  constructor(private http: HttpClient) { }

  notifyLibraryResultsChange() {
    this.showLibraryResultsSubject.next(true);
  }

  checkIfAllDataLoaded() {
    const allLoaded = this.libraries.every((library) => !library.loading);

    if (allLoaded) {
      this.allDataLoadedSubject.next();
    }
  }

  searchFrom() {
    return 0;
  }

  onPageChanged(pageNumber: number) {
    this.page = pageNumber;
    return of();
  }

  getResults(): any[] {
    return this.results;
  }

  setResults(results: any[]): void {
    this.results = results;
    this.currentIndex = 0;
    this.result = this.solrResults[this.currentIndex];
  }

  setCurrentIndex(index: number): void {
    if (index >= 0 && index < this.results.length) {
      this.currentIndex = index;
      this.result = this.solrResults[this.currentIndex];
    }
  }

  setFamilyResult(pid: string) {
    const newResultIndex = this.solrFamilyResults.findIndex((result: any) => result.pid === pid);
    this.result = this.solrFamilyResults[newResultIndex];
  }

  getCurrentResult(): any {
    return this.result;
  }

  getMetadata(pid: string, type: string, baseUrl: string): Observable<any> {
    if (type !== 'potomci') {
      if (this.metadataCache[pid]?.[type]) {
        return of(this.metadataCache[pid][type]);
      }

      if (type === 'solr') {
        return of(this.result);
      }

      if (type === 'image') {
        return of(`${baseUrl}/search/api/client/v7.0/items/${pid}/image`);
      }
    }

    const urlMap: any = {
      mods: `${baseUrl}/search/api/client/v7.0/items/${pid}/metadata/mods`,
      solr: `${baseUrl}/search?q=pid:"${pid}"`,
      ocr: `${baseUrl}/search/api/client/v7.0/items/${pid}/ocr/text`,
      alto: `${baseUrl}/search/api/client/v7.0/items/${pid}/ocr/alto`,
      info: `${baseUrl}/search/api/client/v7.0/items/${pid}/info`,
      potomci: `${baseUrl}/search/api/client/v7.0/search?q=own_parent.pid:"${pid}"&rows=500`
    };

    const responseTypeMap: any = {
      mods: 'text',
      solr: 'json',
      ocr: 'text',
      alto: 'text',
      info: 'json',
      potomci: 'json',
    };

    const url = urlMap[type];
    if (!url) {
      return of(null);
    }

    const responseType = responseTypeMap[type];
    if (!responseType) {
      return of(null);
    }

    return this.http.get(url, { responseType: responseType }).pipe(
      map((response: any) => {
        let responseModified: any;
        if (type === 'potomci') {
          this.solrFamilyResults = response.response.docs;
          responseModified = response.response.docs.map((doc: any) => {
            const baseUrl = `https://dk.kramerius.org/${this.resultsLibrary.code}/`;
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
        }
        this.saveMetadata(pid, type, responseModified);
        return responseModified;
      }),
      catchError((error) => {
        this.saveMetadata(pid, type, null);
        return of(null);
      })
    );
  }

  saveMetadata(pid: string, type: string, data: any): void {
    if (!this.metadataCache[pid]) {
      this.metadataCache[pid] = {};
    }
    this.metadataCache[pid][type] = data;
  }

  getLibraries(): Observable<any[]> {
    return this.http.get<any[]>(this.registrURL).pipe(
      map((libraries) =>
        libraries.filter(
          (library) =>
            library.version && library.version.split('.')[0] === '7'
        )
      )
    );
  }

  searchLibrary(
    url: string,
    additionalColumns: { [key: string]: string[] }
  ): Observable<{ totalCount: number, aggregations: { [key: string]: { [value: string]: number } } }> {
    const fqFilters = this.activeFilters.map(filter => `${filter.filterName}:${filter.filterValue}`).concat(this.activeCustomFilters);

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

    Object.keys(additionalColumns).forEach(key => {
      params = params.append('facet.field', key);
    });

    fqFilters.forEach(filter => {
      params = params.append('fq', filter);
    });

    return this.http.get<any>(`${url}/search/api/client/v7.0/search`, { params }).pipe(
      map(response => {
        const totalCount = response.response.numFound || 0;

        const aggregations: { [key: string]: { [value: string]: number } } = {};
        const facetFields = response.facet_counts?.facet_fields || {};

        Object.keys(additionalColumns).forEach(key => {
          const facetData = facetFields[key] || [];
          aggregations[key] = this.parseFacetWithCounts(facetData);
        });

        return { totalCount, aggregations };
      }),
      catchError(() => {
        console.error(`Chyba při načítání dat z ${url}`);
        return of({ totalCount: 0, aggregations: {} });
      })
    );
  }

  searchLibraryResults(libraryUrl: string, filters: string[]): Observable<any> {
    let params = new HttpParams().set('q', '*:*').set('rows', this.itemsPerPage);

    filters.forEach(filter => {
      params = params.append('fq', filter);
    });

    return this.http.get<any>(`${libraryUrl}/search/api/client/v7.0/search`, { params }).pipe(
      map(response => response.response),
      catchError((error) => {
        console.error('Chyba při vyhledávání výsledků:', error);
        return of({ docs: [] });
      })
    );
  }

  searchResult(pid: string): Observable<any> {
    if (!this.resultsLibrary || !this.resultsLibrary.url) {
      console.error('Library URL není definováno');
      return of({ docs: [] });
    }

    const libraryUrl = this.resultsLibrary.url;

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

  updateLibrariesSearch(): void {
    this.libraries.forEach(library => {
      library.loading = true;
      this.searchLibrary(library.url, this.additionalColumns).subscribe((result) => {
        library.pageCount = result.totalCount;
        library.aggregations = result.aggregations;
        library.loading = false;

        this.checkIfAllDataLoaded();
      });
    });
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
      .append('facet.field', 'ds.img_full.mime');

    return this.http.get<any>(`${url}/search/api/client/v7.0/search`, { params }).pipe(
      map((response) => {
        const facetFields = response.facet_counts?.facet_fields || {};
        return {
          rootModel: this.parseFacet(facetFields['root.model']),
          model: this.parseFacet(facetFields['model']),
          licensesFacet: this.parseFacet(facetFields['licenses.facet']),
          licenses: this.parseFacet(facetFields['licenses']),
          licensesContains: this.parseFacet(facetFields['contains_licenses']),
          licensesOfAncestor: this.parseFacet(facetFields['licenses_of_ancestors']),
          dsImgFullMime: this.parseFacet(facetFields['ds.img_full.mime'])
        };
      }),
      catchError(() => {
        console.error(`Chyba při načítání filtrů z ${url}`);
        return of({ rootModel: [], model: [], licensesFacet: [], licenses: [], licensesContains: [], licensesOfAncestor: [], dsImgFullMime: [] });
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

  toggleFilter(filterName: string, filterValue: string): void {
    const index = this.activeFilters.findIndex(
      filter => filter.filterName === filterName && filter.filterValue === filterValue
    );

    if (index === -1) {
      this.activeFilters.push({ filterName, filterValue });
    } else {
      this.activeFilters.splice(index, 1);
    }

    this.updateLibrariesSearch();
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
    this.updateLibrariesSearch();
  }

  removeAllFilters() {
    this.activeFilters = [];
    this.activeCustomFilters = [];
    this.updateLibrariesSearch();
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

    this.updateLibrariesSearch();
  }

  addColumns(filterName: string, filterValues: string[]): void {
    if (!this.additionalColumns) {
      this.additionalColumns = {};
    }

    if (this.additionalColumns[filterName]) {
      filterValues.forEach(value => {
        if (!this.additionalColumns[filterName].includes(value)) {
          this.additionalColumns[filterName].push(value);
        }
      });
    } else {
      this.additionalColumns[filterName] = [...filterValues];
    }

    this.updateLibrariesSearch();
  }

  removeColumns(filterName: string, filterValues: string[]): void {
    if (!this.additionalColumns || !this.additionalColumns[filterName]) {
      return;
    }

    this.additionalColumns[filterName] = this.additionalColumns[filterName].filter(
      value => !filterValues.includes(value)
    );

    if (this.additionalColumns[filterName].length === 0) {
      delete this.additionalColumns[filterName];
    }

    this.updateLibrariesSearch();
  }

}
