import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ActiveFilter } from '../models/kramerius-active-filter.model';

@Injectable({
  providedIn: 'root',
})
export class KrameriusSearchService {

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

  page: number = 0;
  itemsPerPage: number = 50;
  resultsCount: number = 50;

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
    return of();
  }

  getCurrentRecord() {
    return;
  }

  getCurrentIndex() {
    return 1;
  }

  setCurrentIndex(index: number) {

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
