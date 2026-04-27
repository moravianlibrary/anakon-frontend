import { Injectable } from '@angular/core';
import { MARCQuery } from '../models/marc-query.model';
import { KrameriusQuery } from '../models/kramerius-query.model';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { CoreApiService } from './core-api.service';
import { PersistedQuery, QueryType } from './saved-queries-facade.service';

@Injectable({ providedIn: 'root' })
export class SaveQueryService {
  constructor(private http: HttpClient, private core: CoreApiService) { }

  private headers() { return this.core.authHeader; }
  private url(p: string) { return `${this.core.baseUrl}${p}`; }

  saveQuery(label: string, type: QueryType, query: MARCQuery | KrameriusQuery) {
    return this.http.post(`${this.url('/user-queries')}`, {
      label: `${type}::${label}`,
      query: JSON.stringify(query)
    }, { headers: this.headers() });
  }

  updateQuery(id: string, label: string, type: QueryType, query: MARCQuery | KrameriusQuery) {
    return this.http.patch(`${this.url(`/user-queries/${id}`)}`, {
      label: `${type}::${label}`,
      query: JSON.stringify(query)
    }, { headers: this.headers() });
  }
  deleteQuery(id: string) {
    return this.http.delete(`${this.url(`/user-queries/${id}`)}`, { headers: this.headers() });
  }

  getSavedQueries(): Observable<Array<{
    id: string; created: string; lastModified: string; type: string; label: string; query: any
  }>> {
    return this.http.get<any[]>(this.url('/user-queries'), { headers: this.headers() }).pipe(
      map(rows => rows.map(q => {
        const rawLabel = q.label ?? '';
        const idx = rawLabel.indexOf('::');
        const type = idx !== -1 ? rawLabel.substring(0, idx) : '';
        const cleanLabel = idx !== -1 ? rawLabel.substring(idx + 2) : rawLabel;

        const baseObj = {
          id: q.id,
          created: q.created,
          lastModified: q.lastModified ?? q.last_modified,
          label: cleanLabel,
          query: typeof q.query === 'string' ? JSON.parse(q.query) : q.query
        };

        const typedQuery =
          type.startsWith('marc') ? MARCQuery.fromJson(baseObj) :
            type.startsWith('kramerius') ? KrameriusQuery.fromJson(baseObj) :
              baseObj.query;


        return {
          id: baseObj.id,
          created: baseObj.created,
          lastModified: baseObj.lastModified,
          type,
          label: cleanLabel,
          query: typedQuery
        };
      }))
    );
  }

  getQueryById(id: string) {
    return this.http.get<any>(this.url(`/user-queries/${id}`), { headers: this.headers() }).pipe(
      map(q => {
        const rawLabel = q.label ?? '';
        const idx = rawLabel.indexOf('::');
        const type = idx !== -1 ? rawLabel.substring(0, idx) : '';
        const cleanLabel = idx !== -1 ? rawLabel.substring(idx + 2) : rawLabel;

        const query = typeof q.query === 'string' ? JSON.parse(q.query) : q.query;

        return {
          id: q.id,
          created: q.created,
          lastModified: q.lastModified ?? q.last_modified,
          type,
          label: cleanLabel,
          query
        } as PersistedQuery<any>;
      })
    );
  }


}

