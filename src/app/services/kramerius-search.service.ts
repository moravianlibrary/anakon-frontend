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

  /**
   * Načte knihovny s verzí 7.0.39.
   * @returns Observable seznam knihoven.
   */
  getLibraries(): Observable<any[]> {
    return this.http.get<any[]>(this.registrURL).pipe(
      map((libraries) =>
        libraries.filter(
          (library) =>
            library.version === '7.0.39' && library.new_client_url // Omezíme jen na knihovny s URL
        )
      )
    );
  }

  /**
   * Načte počet stran z konkrétního Solr endpointu knihovny.
   * @param url URL Solr API knihovny.
   * @returns Observable počet stran.
   */
  getPageCount(url: string): Observable<number> {
    const params = new HttpParams()
      .set('q', '*:*')
      .set('fq', 'model:page')
      .set('rows', '0'); // Žádáme jen počet, ne data

    return this.http.get<any>(`${url}/search`, { params }).pipe(
      map((response) => response.response.numFound || 0),
      catchError(() => {
        console.error(`Chyba při načítání dat z ${url}`);
        return [0]; // Pokud se načtení nezdaří, vrátíme 0
      })
    );
  }

  /**
   * Načte knihovny s doplněnými počty stran.
   * @returns Observable seznam knihoven s daty.
   */
  getLibrariesWithPageCounts(): Observable<any[]> {
    return this.getLibraries().pipe(
      switchMap((libraries) => {
        const observables = libraries.map((library) =>
          this.getPageCount(library.new_client_url).pipe(
            map((pageCount) => ({
              ...library,
              pageCount, // Přidáme počet stran
            }))
          )
        );

        // Použijeme forkJoin k provedení všech volání
        return forkJoin(observables);
      }),
      catchError(() => {
        console.error('Chyba při načítání knihoven');
        return of([]); // Pokud se načtení nezdaří, vrátíme prázdný seznam
      })
    );
  }

}
