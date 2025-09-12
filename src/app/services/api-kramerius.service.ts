
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { FieldMetadata } from '../models/kramerius-active-filter.model';

@Injectable({ providedIn: 'root' })
export class ApiKrameriusService {

  private readonly registrURL =
    'https://api.registr.digitalniknihovna.cz/api/libraries';

  constructor(private http: HttpClient) { }

  allFieldTypes: Record<string, FieldMetadata> = {
    "_version_": {
      "type": "long",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "indexer_version": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "full_indexation_in_progress": {
      "type": "boolean",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "pid": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "model": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "created": {
      "type": "date",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "modified": {
      "type": "date",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "indexed": {
      "type": "date",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "keywords.search": {
      "type": "text_fgs",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "keywords.facet": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "geographic_names.search": {
      "type": "text_fgs",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "geographic_names.facet": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "genres.search": {
      "type": "text_fgs",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "genres.facet": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "publishers.search": {
      "type": "text_fgs",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "publishers.facet": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "publication_places.search": {
      "type": "text_fgs",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "publication_places.facet": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "authors": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "authors.search": {
      "type": "text_fgs",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "authors.facet": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "title.search": {
      "type": "text_fgs",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "title.search_*": {
      "type": "text_fgs",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "title.sort": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "titles.search": {
      "type": "text_fgs",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "root.pid": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "root.model": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "root.title": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "root.title.sort": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "own_parent.pid": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "own_parent.model": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "own_parent.title": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "own_parent.title.sort": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "own_pid_path": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "own_model_path": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "rels_ext_index.sort": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "foster_parents.pids": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "in_collections": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "in_collections.direct": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "level": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "pid_paths": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "date.min": {
      "type": "date",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "date.max": {
      "type": "date",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "date_range_start.year": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "date_range_start.month": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "date_range_start.day": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "date_range_end.year": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "date_range_end.month": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "date_range_end.day": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "date.str": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "part.name": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "part.number.str": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "part.number.sort": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "issue.type.sort": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "issue.type.code": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "page.type": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "page.number": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "page.index": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "page.placement": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "track.length": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "id_urnnbn": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "id_ccnb": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "id_uuid": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "id_oclc": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "id_sysno": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "id_barcode": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "id_isbn": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "id_issn": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "id_ismn": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "id_other": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "count_page": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "count_track": {
      "type": "int",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "coords.bbox": {
      "type": "bbox",
      "multivalued": false,
      "indexed": false,
      "stored": false,
      "docValues": false
    },
    "coords.bbox.center": {
      "type": "location_rpt",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "coords.bbox.corner_sw": {
      "type": "location_rpt",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "coords.bbox.corner_ne": {
      "type": "location_rpt",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "languages.facet": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "physical_locations.facet": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "shelf_locators": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "accessibility": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "has_tiles": {
      "type": "boolean",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "ds.img_full.mime": {
      "type": "string",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "collection.desc": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "collection.desc_*": {
      "type": "text_general_not_lemmatized",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "collection.is_standalone": {
      "type": "boolean",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "mdt": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "ddt": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "donator": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "text_ocr": {
      "type": "text_general_not_lemmatized",
      "multivalued": false,
      "indexed": true,
      "stored": true,
      "docValues": false
    },
    "licenses": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "contains_licenses": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "licenses_of_ancestors": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    },
    "licenses.facet": {
      "type": "string",
      "multivalued": true,
      "indexed": true,
      "stored": true,
      "docValues": true
    }
  };
  /* ------------------------------------------------------------------ */
  /*  REGISTR                                                            */
  /* ------------------------------------------------------------------ */

  getLibrariesFromRegistr(): Observable<any[]> {
    return this.http.get<any[]>(this.registrURL);
  }


  /**
   * Vrátí paginovaný seznam dokumentů.
   * --------------------------------------------------------------
   * @param baseUrl   URL digitální knihovny
   * @param fqs       pole Solr filtrů (fq) – již v podobě „field:value“
   * @param sortField jméno pole pro řazení  ('' = bez sort)
   * @param sortOrder 'asc' | 'desc' | undefined
   * @param rows      počet záznamů na stránku
   * @param page      číslo stránky (0‑based)
   */
  searchResults(
    baseUrl: string,
    fqs: string[],
    sortField: string,
    sortOrder: 'asc' | 'desc' | undefined,
    rows: number,
    page: number
  ): Observable<{ docs: any[]; numFound: number }> {

    let p = new HttpParams()
      .set('q', '*:*')
      .set('rows', rows.toString())
      .set('start', (page * rows).toString());

    fqs.forEach(f => p = p.append('fq', f));

    if (sortField && sortOrder) {
      p = p.set('sort', `${sortField} ${sortOrder}`);
    }

    return this.http
      .get<any>(`${baseUrl}/search/api/client/v7.0/search`, { params: p })
      .pipe(
        map(res => ({
          docs: res.response?.docs ?? [],
          numFound: res.response?.numFound ?? 0
        })),
        catchError(() => of({ docs: [], numFound: 0 }))
      );
  }



  /* ------------------------------------------------------------------ */
  /*  AGGREGACE – viz návrh v předchozí odpovědi                         */
  /* ------------------------------------------------------------------ */

  /** Jednorozměrná agregace (facet.field) */
  searchLibraryAgg(
    baseUrl: string,
    fqs: string[],
    facetField: string
  ): Observable<{ total: number; aggs: Record<string, Record<string, number>> }> {

    let p = new HttpParams()
      .set('q', '*:*')
      .set('rows', '0')
      .set('facet', 'true')
      .set('facet.mincount', '1');

    if (facetField) { p = p.append('facet.field', facetField); }
    fqs.forEach(f => p = p.append('fq', f));

    return this.http.get<any>(`${baseUrl}/search/api/client/v7.0/search`, { params: p })
      .pipe(
        map(res => {
          const total = res.response?.numFound ?? 0;
          const aggs = facetField
            ? { [facetField]: this.parseFacetWithCounts(res, facetField) }
            : {};
          return { total, aggs };
        }),
        catchError(() => of({ total: 0, aggs: {} }))
      );
  }

  /** Dvourozměrná agregace (facet.pivot) */
  searchDoubleAgg(
    baseUrl: string,
    fqs: string[],
    rowsField: string,
    colsField: string
  ): Observable<Record<string, Record<string, number>>> {

    const TOTAL_KEY = '__TOTAL__';
    const isRowsOnly = !!rowsField && !colsField;
    const isColsOnly = !rowsField && !!colsField;

    const pivot = `${rowsField || ''},${colsField || ''}`;

    let p = new HttpParams()
      .set('q', '*:*')
      .set('rows', '0')
      .set('facet', 'true')
      .set('facet.pivot', pivot)
      .set('facet.mincount', '1');

    fqs.forEach(f => p = p.append('fq', f));

    return this.http.get<any>(`${baseUrl}/search/api/client/v7.0/search`, { params: p }).pipe(
      map(res => {
        const pivotData = res?.facet_counts?.facet_pivot?.[pivot] ?? [];
        const table: Record<string, Record<string, number>> = {};

        if (isRowsOnly) {
          // pivot: "rowsField," → 1D seznam hodnot rows
          // Výstup: { rowValue: { __TOTAL__: count } }
          for (const row of pivotData) {
            const rowKey = row?.value ?? '';
            const cnt = Number(row?.count ?? 0);
            if (!table[rowKey]) table[rowKey] = {};
            table[rowKey][TOTAL_KEY] = cnt;
          }
          return table;
        }

        if (isColsOnly) {
          // pivot: ",colsField" → 1D seznam hodnot cols
          // Výstup: { __TOTAL__: { colValue: count } }
          table[TOTAL_KEY] = {};
          for (const col of pivotData) {
            const colKey = col?.value ?? '';
            const cnt = Number(col?.count ?? 0);
            table[TOTAL_KEY][colKey] = cnt;
          }
          return table;
        }

        // 2D varianta (oba fiely vyplněné)
        for (const row of pivotData) {
          const rowKey = row?.value ?? '';
          table[rowKey] = table[rowKey] || {};
          const cols = row?.pivot ?? [];
          for (const col of cols) {
            const colKey = col?.value ?? '';
            const cnt = Number(col?.count ?? 0);
            table[rowKey][colKey] = cnt;
          }
        }
        return table;
      }),
      catchError(() => of({}))
    );
  }


  /* ------------------------------------------------------------------ */
  /*  UTILITIES                                                          */
  /* ------------------------------------------------------------------ */

  /** Převod [val, count, val, count…] → { val: count } */
  private parseFacetWithCounts(res: any, field: string)
    : Record<string, number> {

    const raw = res.facet_counts?.facet_fields?.[field] ?? [];
    const out: Record<string, number> = {};
    for (let i = 0; i < raw.length; i += 2) {
      out[raw[i]] = raw[i + 1] ?? 0;
    }
    return out;
  }

  /** Použitelné i jinde */
  escapeSolrQuery(value: string): string {
    return value.replace(/([+\-!():^[\]{}~?"\\])/g, '\\$1')
      .replace(/ /g, '\\ ');
  }
}

// import { HttpClient, HttpParams } from '@angular/common/http';
// import { Injectable } from '@angular/core';
// import { Observable, catchError, map, of } from 'rxjs';
// import { KrameriusQuery } from '../models/kramerius-query.model';
// import { ActiveFilter, FieldMetadata } from '../models/kramerius-active-filter.model';

// @Injectable({
//   providedIn: 'root'
// })
// export class ApiKrameriusService {

//   registrURL: string = 'https://api.registr.digitalniknihovna.cz/api/libraries';



//   constructor(private http: HttpClient) { }

//   getFieldInfo(fieldName: string): FieldMetadata | null {
//     const field = this.allFieldTypes[fieldName];
//     return field ?? null;
//   }

//   getLibrariesFromRegistr(): Observable<any[]> {
//     return this.http.get<any[]>(this.registrURL);
//   }

//   getFilters(url: string, params: any): Observable<any> {
//     return this.http.get<any>(`${url}/search/api/client/v7.0/search`, { params });
//   }

//   search(url: string, query: KrameriusQuery, additionalColumnsFilterName: string, sortField: string, sortOrder: 'asc' | 'desc', rows: number, start: number): Observable<any> {
//     const solrQuery = this.buildSolrSearchQuery(query, sortField, sortOrder, rows, start);
//     let params = new HttpParams({ fromObject: solrQuery });

//     if (additionalColumnsFilterName !== '') {
//       params = params.append('facet.field', additionalColumnsFilterName);
//       params = params.set('facet', 'true');
//       params = params.set('facet.mincount', '1');
//     }
//     return this.http.get(`${url}/search/api/client/v7.0/search`, { params });
//   }

//   // api-kramerius.service.ts  (pouze přibývají, nic nemažeme)

// /** Jednorozměrná agregace pro více knihoven */
// searchLibraryAgg(
//   baseUrl: string,
//   fqs: string[],
//   facetField: string
// ): Observable<{ total: number, aggs: Record<string, Record<string, number>> }> {

//   let p = new HttpParams()
//       .set('q', '*:*')
//       .set('rows', '0')
//       .set('facet', 'true')
//       .set('facet.mincount', '1');

//   if (facetField) { p = p.append('facet.field', facetField); }
//   fqs.forEach(f => p = p.append('fq', f));

//   return this.http.get<any>(`${baseUrl}/search/api/client/v7.0/search`, { params: p })
//     .pipe(
//       map(res => {
//         const total = res.response?.numFound ?? 0;
//         const aggs  = facetField
//           ? { [facetField]: this.parseFacetWithCounts(res, facetField) }
//           : {};
//         return { total, aggs };
//       })
//     );
// }

//   searchResults(
//     url: string,
//     query: KrameriusQuery,
//     additionalFilter: ActiveFilter,
//     sortField: string,
//     sortOrder: 'asc' | 'desc' | undefined,
//     rows: number,
//     start: number
//   ): Observable<any> {
//     const solrQuery = this.buildSolrSearchQuery(query, sortField, sortOrder, rows, start);
//     if (additionalFilter.filterName !== 'Celkem') {
//       const field = this.escapeSolrQuery(additionalFilter.filterName);
//       const input = this.escapeSolrQuery(additionalFilter.filterValue);

//       const additionalFq = `${field}:${input}`;

//       if (solrQuery.fq) {
//         solrQuery.fq = `(${solrQuery.fq}) AND (${additionalFq})`;
//       } else {
//         solrQuery.fq = additionalFq;
//       }
//     }

//     const params = new HttpParams({ fromObject: solrQuery });
//     return this.http.get(`${url}/search/api/client/v7.0/search`, { params }).pipe(
//       map((response: any) => response['response']),
//       catchError(err => {
//         console.error('Chyba při vyhledávání dokumentů:', err);
//         return of({ docs: [], numFound: 0 });
//       })
//     );
//   }

// /** Dvourozměrná (rows × columns) agregace – facet pivot */
// searchDoubleAgg(
//   baseUrl: string,
//   fqs: string[],
//   rowsField: string,
//   colsField: string
// ): Observable<Record<string, Record<string, number>>> {

//   const pivot = `${rowsField},${colsField}`;
//   let p = new HttpParams()
//       .set('q', '*:*')
//       .set('rows', '0')
//       .set('facet', 'true')
//       .set('facet.pivot', pivot)
//       .set('facet.mincount', '1');

//   fqs.forEach(f => p = p.append('fq', f));

//   return this.http.get<any>(`${baseUrl}/search/api/client/v7.0/search`, { params: p })
//     .pipe(
//       map(res => {
//         const pivotData = res.facet_counts?.facet_pivot?.[pivot] ?? [];
//         const table: Record<string, Record<string, number>> = {};

//         /* pivot → {rowValue: {colValue: count}} */
//         pivotData.forEach((row: any) => {
//           table[row.value] = {};
//           row.pivot.forEach((col: any) => {
//             table[row.value][col.value] = col.count;
//           });
//         });
//         return table;
//       })
//     );
// }


//   searchResults(
//     url: string,
//     query: KrameriusQuery,
//     additionalFilter: ActiveFilter,
//     sortField: string,
//     sortOrder: 'asc' | 'desc' | undefined,
//     rows: number,
//     start: number
//   ): Observable<any> {
//     const solrQuery = this.buildSolrSearchQuery(query, sortField, sortOrder, rows, start);
//     if (additionalFilter.filterName !== 'Celkem') {
//       const field = this.escapeSolrQuery(additionalFilter.filterName);
//       const input = this.escapeSolrQuery(additionalFilter.filterValue);

//       const additionalFq = `${field}:${input}`;

//       if (solrQuery.fq) {
//         solrQuery.fq = `(${solrQuery.fq}) AND (${additionalFq})`;
//       } else {
//         solrQuery.fq = additionalFq;
//       }
//     }

//     const params = new HttpParams({ fromObject: solrQuery });
//     return this.http.get(`${url}/search/api/client/v7.0/search`, { params }).pipe(
//       map((response: any) => response['response']),
//       catchError(err => {
//         console.error('Chyba při vyhledávání dokumentů:', err);
//         return of({ docs: [], numFound: 0 });
//       })
//     );
//   }

//   escapeSolrQuery(value: string): string {
//     return value.replace(/([+\-!():^[\]{}~?"\\])/g, '\\$1').replace(/ /g, '\\ ');
//   }

//   buildSolrSearchQuery(query: KrameriusQuery, sortField: string, sortOrder: 'asc' | 'desc' | undefined, rows: number, start: number): any {
//     const fqFilters: string[] = [];

//     query.groups.forEach(group => {
//       const conditions: string[] = group.rules.map(rule => {

//         const type = this.getFieldInfo(rule.key)?.type || 'string';
//         const field = this.escapeSolrQuery(rule.key);
//         const input = rule.input.trim();

//         if (input === '') {
//           return `-${field}:*`;
//         } else {
//           switch (type) {
//             case 'boolean':
//               if (input !== 'true' && input !== 'false') return '*:*';
//               return `${field}:${input}`;
//             case 'int':
//             case 'long':
//               return `${field}:${input}`;
//             case 'date':
//               return `${field}:[${input} TO ${input}]`;
//             case 'string':
//             default:
//               return `${field}:${this.escapeSolrQuery(input)}`;
//           }
//         }
//       });

//       if (conditions.length > 0) {
//         if (conditions.length === 1) {
//           fqFilters.push(conditions[0]);
//         } else {
//           const groupJoined = group.operator === 'OR'
//             ? `(${conditions.join(' OR ')})`
//             : `(${conditions.join(' AND ')})`;
//           fqFilters.push(groupJoined);
//         }
//       }
//     });

//     let fqJoined = '';
//     if (fqFilters.length === 1) {
//       fqJoined = fqFilters[0];
//     } else if (fqFilters.length > 1) {
//       if (query.operator === 'OR') {
//         fqJoined = `(${fqFilters.join(' OR ')})`;
//       } else {
//         fqJoined = `(${fqFilters.join(' AND ')})`;
//       }
//     }

//     const finalQuery = {
//       q: '*:*',
//       rows,
//       start,
//       ...(fqJoined ? { fq: fqJoined } : {}),
//       ...(sortField && sortOrder ? { sort: `${sortField} ${sortOrder}` } : {})
//     };


//     return finalQuery;
//   }


// }