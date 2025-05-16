import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { KrameriusQuery } from '../models/kramerius-query.model';

@Injectable({
  providedIn: 'root'
})
export class ApiKrameriusService {

  registrURL: string = 'https://api.registr.digitalniknihovna.cz/api/libraries';

  constructor(private http: HttpClient) { }

  getLibraries(): Observable<any[]> {
    return this.http.get<any[]>(this.registrURL);
  }

  getFilters(url: string, params: any): Observable<any> {
    return this.http.get<any>(`${url}/search/api/client/v7.0/search`, { params });
  }

  search(url: string, query: KrameriusQuery, sortField: string, sortOrder: 'asc' | 'desc', rows: number, start: number): Observable<any> {
    const solrQuery = this.buildSolrSearchQuery(query, sortField, sortOrder, rows, start);
    const params = new HttpParams({ fromObject: solrQuery });
    return this.http.get(`${url}/search/api/client/v7.0/search`, { params });
  }


  buildSolrSearchQuery(query: KrameriusQuery, sortField: string, sortOrder: 'asc' | 'desc', rows: number, start: number): any {
    const fqFilters: string[] = [];

    query.groups.forEach(group => {
      const conditions: string[] = group.rules.map(rule => {
        const field = rule.key;
        const input = rule.input;
        return `${field}:${input}`;
      });

      const joined = group.operator === 'OR'
        ? `(${conditions.join(' OR ')})`
        : `(${conditions.join(' AND ')})`;

      fqFilters.push(joined);
    });

    const fqJoined = query.operator === 'OR'
      ? `(${fqFilters.join(' OR ')})`
      : `(${fqFilters.join(' AND ')})`

    const finalQuery = {
      q: '*:*',
      fq: fqJoined,
      rows,
      start,
      ...(sortField && sortOrder ? { sort: `${sortField} ${sortOrder}` } : {})
    };

    return finalQuery;
  }


}
