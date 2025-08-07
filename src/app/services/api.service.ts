import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { MARCQuery, MARCGroup, MARCField, MarcRule } from '../models/marc-query.model';
import { AuthService } from './auth.service';
import { determineFieldType, extractFieldCode, extractSubfieldCode } from '../utils/marc-utils';
import { EnvironmentService } from './environment.service';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  anakonApiServiceBaseUrl = this.envService.get('anakonApiServiceBaseUrl');
  elasticBaseUrl = this.envService.get('elasticBaseUrl');

  constructor(private envService: EnvironmentService, private http: HttpClient, private auth: AuthService) { }

  private buildMARCElasticSearchQuery(MARCQuery: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, searchAgg: boolean, limit: number, from: number, aggFields: MARCField[] = []): any {
    const libraryCondition = {
      match: { library: MARCQuery.library }
    };

    const mainMust: any = [libraryCondition]; // Přidání podmínky na library

    if (MARCQuery.base !== 'VŠE' && MARCQuery.base !== '') {
      const baseCondition = {
        match: { base: MARCQuery.base }
      };
      mainMust.push(baseCondition);
    }

    if (!searchAgg && aggFields.length > 0) {
      aggFields.forEach(field => {

        let condition: any;
        let nestedConditions: any[] = [];

        field.rules.forEach(rule => {
          nestedConditions.push(this.createDfCondition(rule, field.fieldCode));
        })

        condition = {
          nested: {
            path: determineFieldType(field.fieldCode) + '_' + field.fieldCode,
            query: {
              bool: {
                must: nestedConditions
              }
            }
          }
        };

        mainMust.push(condition);

      });
    }

    const queryMustShould: any[] = []; // Operator na úrovni query (AND/OR)

    MARCQuery.groups.forEach((group: MARCGroup, index: number) => {
      const groupConditions: any[] = [];

      group.fields.forEach(field => {

        let condition: any;
        let nestedConditions: any[] = [];

        if (determineFieldType(field.fieldCode) === 'cf') {
          const rule = field.rules[0];
          const indexFrom = (Number(rule.subfieldCode.split('-')[0]));
          const elasticField = `cf_${field.fieldCode}.keyword`;
          condition = {
            regexp: {
              [elasticField]: { value: `.{${indexFrom}}${rule.input}.*`, flags: 'NONE' }
            }
          };
        }

        else {
          field.rules.forEach(rule => {
            // if (rule.expanded) {
            //   const inputs = rule.input.split('\n').filter(i => i.trim() !== '');
            //   inputs.forEach(val => {
            //     const newRule = { ...rule, input: val };
            //     nestedConditions.push(this.createDfCondition(newRule));
            //   });
            // }
            // else {
            nestedConditions.push(this.createDfCondition(rule, field.fieldCode));
            // }
          })

          condition = {
            nested: {
              path: determineFieldType(field.fieldCode) + '_' + field.fieldCode,
              query: {
                bool: {
                  must: nestedConditions
                }
              }
            }
          };
        }

        // Přidání podmínky do skupiny
        if (group.operator === 'AND' || group.operator === 'OR') {
          groupConditions.push(condition);
        } else if (group.operator === undefined) {
          if (MARCQuery.operator !== undefined) {
            queryMustShould.push(condition);
          } else {
            mainMust.push(condition);
          }
        }
      });

      if (group.operator === 'AND') {
        if (MARCQuery.operator !== undefined) {
          queryMustShould.push({ bool: { must: groupConditions } });
        } else {
          mainMust.push({ bool: { must: groupConditions } });
        }
      } else if (group.operator === 'OR') {
        if (MARCQuery.operator !== undefined) {
          queryMustShould.push({ bool: { should: groupConditions, minimum_should_match: 1 } });
        } else {
          mainMust.push({ bool: { should: groupConditions, minimum_should_match: 1 } });
        }
      }
    });

    if (MARCQuery.operator === 'AND') {
      mainMust.push({ bool: { must: queryMustShould } });
    } else if (MARCQuery.operator === 'OR') {
      mainMust.push({ bool: { should: queryMustShould, minimum_should_match: 1 } });
    }

    const aggregations: any = {};

    if (searchAgg) {
      const selectedAggs = [MARCQuery.aggregation1, MARCQuery.aggregation2, MARCQuery.aggregation3]
        .filter(agg => agg && agg.userSelected && agg.fieldCode && agg.subfieldCode);

      let lastAgg = aggregations;
      let lastNestedPath = '';

      selectedAggs.forEach((aggregation, index) => {
        const fieldType = determineFieldType(aggregation.fieldCode);
        const nestedPath = `${fieldType}_${aggregation.fieldCode}`;
        const fullCode = `${nestedPath}.${aggregation.subfieldCode}`;
        const baseAgg = {
          terms: {
            field: `${fullCode}.keyword`,
            size: limit
          }
        };

        if (index === 0) {
          lastAgg[nestedPath + '_nested'] = {
            nested: { path: nestedPath },
            aggs: {
              [fullCode]: baseAgg
            }
          };
          lastAgg = lastAgg[nestedPath + '_nested'].aggs[fullCode];
          lastNestedPath = nestedPath;
        } else {
          if (nestedPath !== lastNestedPath) {
            lastAgg.aggs = lastAgg.aggs || {};
            lastAgg.aggs['to_root'] = {
              reverse_nested: {},
              aggs: {
                [nestedPath + '_nested']: {
                  nested: { path: nestedPath },
                  aggs: {
                    [fullCode]: baseAgg
                  }
                }
              }
            };
            lastAgg = lastAgg.aggs['to_root'].aggs[nestedPath + '_nested'].aggs[fullCode];
            lastNestedPath = nestedPath;
          } else {
            lastAgg.aggs = lastAgg.aggs || {};
            lastAgg.aggs[fullCode] = baseAgg;
            lastAgg = lastAgg.aggs[fullCode];
          }
        }

        const isLast = index === selectedAggs.length - 1;
        if (isLast) {
          lastAgg.aggs = {
            to_root: {
              reverse_nested: {}
            }
          };
        }
      });
    }



    const size = searchAgg ? 0 : limit;

    let sort: any = undefined;

    if (sortField && sortOrder && !searchAgg) {
      const fieldCode = extractFieldCode(sortField);
      const subfieldCode = extractSubfieldCode(sortField);
      const fieldType = determineFieldType(fieldCode);
      const elasticField = `${fieldType}_${fieldCode}.${subfieldCode}.keyword`;

      sort = [
        {
          [elasticField]: {
            order: sortOrder,
            ...(fieldType === 'df'
              ? {
                nested: {
                  path: `${fieldType}_${fieldCode}`,
                  filter: {
                    exists: { field: `${fieldType}_${fieldCode}.${subfieldCode}` }
                  }
                }
              }
              : {})
          }
        }
      ];

    }


    return {
      size: size,
      track_total_hits: true,
      from: from,
      query: {
        bool: {
          must: mainMust
        }
      },
      aggs: Object.keys(aggregations).length ? aggregations : undefined,
      sort: sort ? sort : undefined
    };
  }

  search(query: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, searchAgg: boolean, size: number, from: number, aggRules: MARCField[] = []): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });

    // const testQuery = {
    //   "size": 0,
    //   "query": {
    //     "bool": {
    //       "must": [
    //         { "match": { "library": "mzk" } }
    //       ]
    //     }
    //   },
    //   "aggs": {
    //     "df_700_nested": {
    //       "nested": { "path": "df_700" },
    //       "aggs": {
    //         "df_700.a": {
    //           "terms": { "field": "df_700.a.keyword", "size": 10 },
    //           "aggs": {
    //             "df_700.4": {
    //               "terms": { "field": "df_700.4.keyword", "size": 10 },
    //               "aggs": {
    //                 "df_100_nested": {
    //                   "nested": { "path": "df_100" },
    //                   "aggs": {
    //                     "df_100.4": {
    //                       "terms": { "field": "df_100.4.keyword", "size": 10 }
    //                     }
    //                   }
    //                 }
    //               }

    //             }
    //           }
    //         }
    //       }
    //     }
    //   }
    // }

    let modifiedQuery = this.modifyQueryForSearch(query);

    const body = this.buildMARCElasticSearchQuery(modifiedQuery, sortField, sortOrder, searchAgg, size, from, aggRules);
    return this.http.post(this.anakonApiServiceBaseUrl + '/search', body, { headers: headers });
  }

  modifyQueryForSearch(query: MARCQuery): MARCQuery {
    let ruleCounter = 0;
    let fieldCounter = 0;

    const modifiedGroups = query.groups.map(group => {
      const newFields: MARCField[] = [];

      for (const field of group.fields) {
        let expandedHandled = false;

        for (const rule of field.rules) {
          if (rule.expanded && typeof rule.input === 'string') {
            const values = rule.input
              .split('\n')
              .map(v => v.trim())
              .filter(v => v !== '');

            for (const value of values) {
              const newRule = new MarcRule(
                `mod-rule-${ruleCounter++}`,
                rule.subfieldCode,
                rule.comparison,
                value,
                rule.subfieldUserSelected,
                false
              );

              const newField = new MARCField(
                `mod-field-${fieldCounter++}`,
                field.fieldCode,
                field.fieldUserSelected,
                [newRule]
              );

              newFields.push(newField);
            }

            expandedHandled = true;
          }
        }

        if (!expandedHandled) {
          newFields.push(field);
        }
      }

      return new MARCGroup(group.id, newFields, group.operator);
    });

    return {
      ...query,
      groups: modifiedGroups,
      modifiedAfterSearch: true
    };
  }




  private createDfCondition(rule: MarcRule, fieldCode: string): any {
    const fieldPath = `df_${fieldCode}.${rule.subfieldCode}.keyword`;
    let ruleInput = rule.input?.trim() ?? '';

    if (rule.subfieldCode === 'ind_1' || rule.subfieldCode === 'ind_2') {
      ruleInput = '_' + ruleInput;
    }

    const isWildcard = ruleInput.includes('*');
    const isEmpty = ruleInput === '';

    if (rule.comparison === 'equals') {
      if (isEmpty) {
        return { exists: { field: fieldPath } };
      } else if (isWildcard) {
        return { wildcard: { [fieldPath]: ruleInput } };
      } else {
        return { wildcard: { [fieldPath]: `*${ruleInput}*` } };
      }
    }

    if (rule.comparison === 'not-equals') {
      if (isEmpty) {
        return { bool: { must_not: { exists: { field: fieldPath } } } };
      } else if (isWildcard) {
        return { bool: { must_not: { wildcard: { [fieldPath]: ruleInput } } } };
      } else {
        return { bool: { must_not: { wildcard: { [fieldPath]: `*${ruleInput}*` } } } };
      }
    }

    throw new Error(`Unsupported comparison type: ${rule.comparison}`);
  }




  getAuth(): string {
    // return btoa('anakon_read_only:ieki5eiQuomee');
    return btoa(this.auth.getCredentials());
  }

  getLibrariesWithBasesViaAggregation(): Observable<{ [library: string]: string[] }> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });

    const body = {
      size: 0,
      aggs: {
        libraries: {
          terms: {
            field: 'library.keyword',
            size: 100
          },
          aggs: {
            bases: {
              terms: {
                field: 'base.keyword',
                size: 100
              }
            }
          }
        }
      }
    };

    return this.http.post<any>(`${this.anakonApiServiceBaseUrl}/search`, body, { headers }).pipe(
      map(response => {
        const librariesWithBases: { [library: string]: string[] } = {};
        response.aggregations.libraries.buckets.forEach((libraryBucket: any) => {
          librariesWithBases[libraryBucket.key] = libraryBucket.bases.buckets.map((baseBucket: any) => baseBucket.key);
        });
        return librariesWithBases;
      }),
      catchError(error => {
        console.error('Chyba při načítání knihoven a bází z agregace:', error);
        return of({});
      })
    );
  }

  getAutocompleteResults(
    searchTerm: string,
    library: string,
    base: string,
    fullCode: string
  ): Observable<string[]> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });


    const isControlField = determineFieldType(fullCode) === 'cf';
    const isDataField = determineFieldType(fullCode) === 'df';

    const fieldParts = fullCode.split('.');
    const field = fieldParts[0];
    const subfieldCode = fieldParts[1];
    const fieldPath = `df_${field}.keyword`;

    const baseConditions: any[] = [{ match: { library } }];
    if (base !== 'VŠE' && base !== '') {
      baseConditions.push({ match: { base } });
    }

    const query: any = {
      bool: {
        must: baseConditions
      }
    };

    const searchRegex = searchTerm.replace(/\*/g, '.*');

    if (isControlField) {
      const fromIndex: number = NaN;
      const toIndex: number = NaN;
      if (subfieldCode) {
        const [fromIndex, toIndex] = subfieldCode.split('-').map(s => parseInt(s, 10));
      }

      let pattern = '';
      if (!isNaN(fromIndex) && isNaN(toIndex)) {
        pattern = `.{${fromIndex}}${searchRegex}.*`;
      } else if (!isNaN(fromIndex) && !isNaN(toIndex)) {
        const maxLength = toIndex - fromIndex + 1;
        const safeTerm = searchRegex.substring(0, maxLength);
        pattern = `.{${fromIndex}}${safeTerm}.*`;
      } else {
        pattern = `${searchRegex}.*`;
      }

      query.bool.must.push({
        regexp: {
          [fieldPath]: {
            value: pattern,
            flags: 'NONE'
          }
        }
      });
    }

    const body: any = {
      size: 0,
      query,
      aggs: {}
    };

    const termsAgg = {
      terms: {
        field: isDataField ? 'df_' + fullCode + '.keyword' : fieldPath,
        size: 20,
        order: { _count: 'desc' },
        ...(isDataField ? { include: `${searchRegex}.*` } : {})
      }
    };

    if (isDataField) {
      const nestedPath = `df_${field}`;
      body.aggs[nestedPath + '_nested'] = {
        nested: { path: nestedPath },
        aggs: {
          ['df_' + fullCode]: termsAgg
        }
      };
    } else {
      body.aggs[field] = termsAgg;
    }

    return this.http.post<any>(`${this.anakonApiServiceBaseUrl}/search`, body, { headers }).pipe(
      map(response => {
        let buckets;

        if (isDataField) {
          const nestedPath = `df_${field}`;
          buckets = response.aggregations?.[nestedPath + '_nested']?.['df_' + fullCode]?.buckets;
          return (buckets ?? []).map((b: any) => b.key);
        } else {
          buckets = response.aggregations?.[field]?.buckets;

          return (buckets ?? []).map((b: any) => {
            const val = b.key as string;

            if (!subfieldCode) return val;

            const [from, to] = subfieldCode.split('-').map(Number);

            if (!isNaN(from) && isNaN(to)) {
              return val.slice(from);
            }

            if (!isNaN(from) && !isNaN(to)) {
              return val.slice(from, to + 1);
            }

            return val;
          });
        }
      }),
      catchError(error => {
        console.error('Chyba při autocomplete dotazu:', error);
        return of([]);
      })
    );
  }


  private headers() {
    return new HttpHeaders({
      'Content-Type': 'application/json; charset=utf-8',
      'Authorization': 'Basic ' + this.getAuth()
    });
  }
  private post<T>(url: string, body: any) {
    return this.http.post<T>(`${this.anakonApiServiceBaseUrl}${url}`, body,
      { headers: this.headers() });
  }
  private patch<T>(url: string, body: any) {
    return this.http.patch<T>(`${this.anakonApiServiceBaseUrl}${url}`, body,
      { headers: this.headers() });
  }
  private del(url: string) {
    return this.http.delete(`${this.anakonApiServiceBaseUrl}${url}`,
      { headers: this.headers() });
  }
  private get<T>(url: string) {
    return this.http.get<T>(`${this.anakonApiServiceBaseUrl}${url}`,
      { headers: this.headers() });
  }

  getSavedQueries(): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });
    return this.http.get(this.anakonApiServiceBaseUrl + `/user-queries`, { headers: headers });
  }

  saveQuery(label: string, query: MARCQuery) {
    return this.post('/user-queries', {
      label,
      type: 'marc',
      query: JSON.stringify(query)
    });
  }

  updateQuery(id: string, label: string, query: MARCQuery) {
    return this.patch(`/user-queries/${id}`, {
      label,
      type: 'marc',
      query: JSON.stringify(query)
    });
  }

  deleteQuery(id: string) {
    return this.del(`/user-queries/${id}`);
  }


}





