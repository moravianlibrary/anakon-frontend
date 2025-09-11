// src/app/services/kramerius-diagnostics.service.ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { KrameriusLibrary } from '../models/kramerius-library.model';

export type DiagnosticSelection = {
  groupCode: string;   // např. 'root.model' nebo 'page.type'
  itemCode: string;    // např. 'periodical'
  label: string;       // hezký název do řádku tabulky
};

export type DiagnosticsMatrix = Record<string /*diagKey*/, Record<string /*lib.code*/, number>>;

@Injectable({ providedIn: 'root' })
export class KrameriusDiagnosticsService {

  libs: KrameriusLibrary[] = [];                   // sloupce
  rows: DiagnosticSelection[] = [];                // řádky (diagnostiky)
  matrix: DiagnosticsMatrix = {};                  // diagKey -> lib.code -> count
  totalsByLib: Record<string, number> = {};        // Celkem pro knihovny

  loading$ = new BehaviorSubject<boolean>(false);
  ready$ = new BehaviorSubject<boolean>(false);

  constructor(private http: HttpClient) { }

  private escapeLucene(s: string): string {
    return s.replace(/([+\-!(){}\[\]^"~*?:\\/]|&&|\|\|)/g, '\\$1');
  }
  private fqEquals(field: string, value: string) {
    return `${field}:"${this.escapeLucene(value)}"`;
  }


  /** jednoduchý mapper (pro teď 1:1), sem se později nasype „hardcoded“ logika */
  private buildFqs(sel: DiagnosticSelection): string[] {
    return [this.fqEquals(sel.groupCode, sel.itemCode)];
  }

  private getCount(libraryUrl: string, fqs: string[]) {
    let params = new HttpParams().set('q', '*:*').set('rows', '0');
    fqs.forEach(fq => params = params.append('fq', fq));
    return this.http.get<any>(`${libraryUrl}/search/api/client/v7.0/search`, { params }).pipe(
      map(r => Number(r?.response?.numFound ?? 0)),
      catchError(() => of(0))
    );
  }
  private getTotalForLibrary(libraryUrl: string) {
    return this.getCount(libraryUrl, []);
  }

  runDiagnostics(libs: KrameriusLibrary[], selections: DiagnosticSelection[]) {
    this.loading$.next(true);
    this.ready$.next(false);

    this.libs = [...libs];
    this.rows = [...selections];

    // prázdná matice
    this.matrix = {};
    const diagKeys = selections.map(s => `${s.groupCode}::${s.itemCode}`);
    diagKeys.forEach(k => this.matrix[k] = {});
    this.totalsByLib = {};

    const perLibCalls = libs.map(lib => {
      const total$ = this.getTotalForLibrary(lib.url).pipe(
        map(n => ({ type: 'total' as const, libCode: lib.code, count: n }))
      );
      const diagCalls = selections.map(sel => {
        const key = `${sel.groupCode}::${sel.itemCode}`;
        return this.getCount(lib.url, this.buildFqs(sel)).pipe(
          map(n => ({ type: 'diag' as const, libCode: lib.code, key, count: n }))
        );
      });
      return forkJoin([total$, ...diagCalls]);
    });

    forkJoin(perLibCalls).subscribe({
      next: all => {
        all.flat().forEach(item => {
          if (item.type === 'total') this.totalsByLib[item.libCode] = item.count;
          else this.matrix[item.key][item.libCode] = item.count;
        });
        this.loading$.next(false);
        this.ready$.next(true);
      },
      error: () => {
        this.loading$.next(false);
        this.ready$.next(false);
      }
    });
  }
}
