import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, Subject, forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class KrameriusSearchService {

  registrURL: string = 'https://api.registr.digitalniknihovna.cz/api/libraries';

  libraries: any[] = [];

  fRootModels: string[] = [];
  fModels: string[] = [];
  fLicenses: string[] = [];
  fYearFrom: string | null = null;
  fYearTo: string | null = null;

  additionalFilters: { [key: string]: string[] } = {};
  userFilters: string[] = [];

  private allDataLoadedSubject = new Subject<void>();

  allDataLoaded$ = this.allDataLoadedSubject.asObservable();

  constructor(private http: HttpClient) { }

  checkIfAllDataLoaded() {
    const allLoaded = this.libraries.every((library) => !library.loading);

    if (allLoaded) {
      this.allDataLoadedSubject.next();
    }
  }

  getLibraries(): Observable<any[]> {
    return this.http.get<any[]>(this.registrURL).pipe(
      map((libraries) =>
        libraries.filter(
          (library) =>
            library.version === '7.0.39'
        )
      )
    );
  }


  searchLibrary(
    url: string,
    filters: { [key: string]: string[] },
    additionalFilters: { [key: string]: string[] }
  ): Observable<{ totalCount: number, aggregations: { [key: string]: { [value: string]: number } } }> {
    const fqFilters = [
      ...(filters['root.model'] || []).map(filter => `root.model:${filter}`),
      ...(filters['model'] || []).map(filter => `model:${filter}`),
      ...(filters['licenses'] || []).map(filter => `licenses:${filter}`),
      ...this.userFilters
    ];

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

    Object.keys(additionalFilters).forEach(key => {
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

        Object.keys(additionalFilters).forEach(key => {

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
      const filters = {
        'root.model': this.fRootModels,
        'model': this.fModels,
        'licenses': this.fLicenses,
      };
      library.loading = true;
      this.searchLibrary(library.url, filters, this.additionalFilters).subscribe((result) => {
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
      .append('facet.field', 'licenses');

    return this.http.get<any>(`${url}/search/api/client/v7.0/search`, { params }).pipe(
      map((response) => {

        const facetFields = response.facet_counts?.facet_fields || {};
        return {
          rootModel: this.parseFacet(facetFields['root.model']),
          model: this.parseFacet(facetFields['model']),
          licenses: this.parseFacet(facetFields['licenses']),
        };
      }),
      catchError(() => {
        console.error(`Chyba při načítání filtrů z ${url}`);
        return of({ rootModel: [], model: [], licenses: [] });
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

  toggleFilter(filter: string, filterList: string[]): void {
    const index = filterList.indexOf(filter);
    if (index === -1) {
      filterList.push(filter);
    } else {
      filterList.splice(index, 1);
    }
    this.updateLibrariesSearch();
  }

  dateRangeChanged(event: { from: number | null; to: number | null; }): void {
    this.fYearFrom = event.from !== null ? event.from.toString() : null;
    this.fYearTo = event.to !== null ? event.to.toString() : null;
    this.updateLibrariesSearch();
  }

  addColumns(filterName: string, filterValues: string[]): void {
    if (!this.additionalFilters) {
      this.additionalFilters = {};
    }

    if (this.additionalFilters[filterName]) {
      filterValues.forEach(value => {
        if (!this.additionalFilters[filterName].includes(value)) {
          this.additionalFilters[filterName].push(value);
        }
      });
    } else {
      this.additionalFilters[filterName] = [...filterValues];
    }

    this.updateLibrariesSearch();
  }


  addUserFilter(filter: string): void {
    this.userFilters.push(filter);
    this.updateLibrariesSearch();
  }

  removeUserFilter(filter: string): void {
    const index = this.userFilters.indexOf(filter);
    if (index > -1) {
      this.userFilters.splice(index, 1);
    }
    this.updateLibrariesSearch();
  }

}