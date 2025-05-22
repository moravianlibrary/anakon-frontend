import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { KrameriusQuery } from '../models/kramerius-query.model';

@Injectable({
  providedIn: 'root'
})
export class ApiKrameriusService {

  registrURL: string = 'https://api.registr.digitalniknihovna.cz/api/libraries';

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

  searchResults(
    url: string,
    query: KrameriusQuery,
    sortField: string,
    sortOrder: 'asc' | 'desc' | undefined,
    rows: number,
    start: number
  ): Observable<any> {
    const solrQuery = this.buildSolrSearchQuery(query, sortField, sortOrder, rows, start);
    const params = new HttpParams({ fromObject: solrQuery });
    return this.http.get(`${url}/search/api/client/v7.0/search`, { params }).pipe(
      map((response: any) => response['response']),
      catchError(err => {
        console.error('Chyba při vyhledávání dokumentů:', err);
        return of({ docs: [], numFound: 0 });
      })
    );
  }

  escapeSolrQuery(value: string): string {
    return value.replace(/([+\-!():^[\]{}~?"\\])/g, '\\$1').replace(/ /g, '\\ ');
  }

  buildSolrSearchQuery(query: KrameriusQuery, sortField: string, sortOrder: 'asc' | 'desc' | undefined, rows: number, start: number): any {
    const fqFilters: string[] = [];

    query.groups.forEach(group => {
      const conditions: string[] = group.rules.map(rule => {

        const type = this.allFieldTypes[rule.key] || 'string';
        const field = this.escapeSolrQuery(rule.key);
        const input = rule.input.trim();

        if (input === '') {
          return `-${field}:*`;
        } else {
          switch (type) {
            case 'boolean':
              if (input !== 'true' && input !== 'false') return '*:*';
              return `${field}:${input}`;
            case 'int':
            case 'long':
              return `${field}:${input}`;
            case 'date':
              return `${field}:[${input} TO ${input}]`;
            case 'string':
            default:
              return `${field}:${this.escapeSolrQuery(input)}`;
          }
        }
      });

      if (conditions.length > 0) {
        if (conditions.length === 1) {
          fqFilters.push(conditions[0]);
        } else {
          const groupJoined = group.operator === 'OR'
            ? `(${conditions.join(' OR ')})`
            : `(${conditions.join(' AND ')})`;
          fqFilters.push(groupJoined);
        }
      }
    });

    let fqJoined = '';
    if (fqFilters.length === 1) {
      fqJoined = fqFilters[0];
    } else if (fqFilters.length > 1) {
      if (query.operator === 'OR') {
        fqJoined = `(${fqFilters.join(' OR ')})`;
      } else {
        fqJoined = `(${fqFilters.join(' AND ')})`;
      }
    }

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
