import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class KrameriusSearchService {
  registrURL: string = 'https://api.registr.digitalniknihovna.cz/api/libraries';

  constructor(private http: HttpClient) { }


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


  getPageCount(url: string): Observable<number> {
    const params = new HttpParams()
      .set('q', '*:*')
      .set('fq', 'model:page')
      .set('rows', '0');

    return this.http.get<any>(`${url}/search/api/client/v7.0/search`, { params }).pipe(
      map((response) => response.response.numFound || 0),
      catchError(() => {
        console.error(`Chyba při načítání dat z ${url}`);
        return [0];
      })
    );
  }

  search(url: string, filters: { [key: string]: string }): Observable<number> {
    const params = new HttpParams({ fromObject: { ...filters, rows: '0' } });

    return this.http.get<any>(`${url}/search/api/client/v7.0/search`, { params }).pipe(
      map((response) => response.response.numFound || 0),
      catchError(() => {
        console.error(`Chyba při načítání dat z ${url}`);
        return of(0);
      })
    );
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
        console.log(response);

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






}
