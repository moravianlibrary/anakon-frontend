import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { MARCQuery, MARCGroup, MARCField, MarcRule } from '../models/marc-query.model';
import { AuthService } from './auth.service';
import { extractFieldCode } from '../utils/marc-utils';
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

    if (MARCQuery.base !== '_all' && MARCQuery.base !== '') {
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
          nestedConditions.push(this.createDfCondition(rule));
        })

        condition = {
          nested: {
            path: field.type + '_' + field.fieldCode,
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

        if (field.type === 'cf') {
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
            nestedConditions.push(this.createDfCondition(rule));
            // }
          })

          condition = {
            nested: {
              path: field.type + '_' + field.fieldCode,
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
      let lastAgg = aggregations;
      let lastNestedPath = '';

      MARCQuery.aggregations.forEach((aggregation: MarcRule, index: number) => {
        const fieldCode = extractFieldCode(aggregation.fullCode);
        const elasticField = `${aggregation.fullCode}.keyword`;
        const nestedPath = `df_${fieldCode}`;

        const baseAgg = {
          terms: {
            field: elasticField,
            size: limit
          }
        };

        if (index === 0) {
          lastAgg[nestedPath + '_nested'] = {
            nested: { path: nestedPath },
            aggs: {
              [aggregation.fullCode]: baseAgg
            }
          };
          lastAgg = lastAgg[nestedPath + '_nested'].aggs[aggregation.fullCode];
          lastNestedPath = nestedPath;
        } else {
          // pokud měníme nested pole, přidáme reverse_nested
          if (nestedPath !== lastNestedPath) {
            lastAgg.aggs = lastAgg.aggs || {};
            lastAgg.aggs['to_root'] = {
              reverse_nested: {},
              aggs: {
                [nestedPath + '_nested']: {
                  nested: { path: nestedPath },
                  aggs: {
                    [aggregation.fullCode]: baseAgg
                  }
                }
              }
            };
            lastAgg = lastAgg.aggs['to_root'].aggs[nestedPath + '_nested'].aggs[aggregation.fullCode];
            lastNestedPath = nestedPath;
          } else {
            lastAgg.aggs = lastAgg.aggs || {};
            lastAgg.aggs[aggregation.fullCode] = baseAgg;
            lastAgg = lastAgg.aggs[aggregation.fullCode];
          }
        }

        // Pokud jsme na poslední agregaci – přidáme reverse_nested pro získání počtu záznamů
        const isLast = index === MARCQuery.aggregations.length - 1;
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

    const sort = sortField && sortOrder && !MARCQuery.aggregations.length ? [
      {
        [`${sortField}.keyword`]: {
          order: sortOrder,
          ...(sortField.startsWith('df_')
            ? {
              nested: {
                path: `df_${sortField.split('.')[0].split('_')[1]}`,
                filter: {
                  exists: {
                    field: sortField
                  }
                }
              }
            }
            : {})
        }
      }
    ]
      : undefined;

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
    console.log(query);

    console.log(modifiedQuery);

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
                rule.fullCode,
                rule.subfieldCode,
                rule.comparison,
                value,
                rule.subfieldUserSelected,
                false
              );

              const newField = new MARCField(
                `mod-field-${fieldCounter++}`,
                field.quantifier,
                field.fieldCode,
                field.fieldUserSelected,
                [newRule]
              );

              newField.type = field.type;

              newFields.push(newField);
            }

            expandedHandled = true;
          }
        }

        if (!expandedHandled) {
          newFields.push(field);
        }
      }

      return {
        ...group,
        fields: newFields
      };
    });

    return {
      ...query,
      groups: modifiedGroups,
      modifiedAfterSearch: true
    };
  }




  saveQuery(label: string, query: string): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });
    const body = {
      label: label,
      query: query
    }
    return this.http.post(this.anakonApiServiceBaseUrl + `/user-queries`, body, { headers: headers });
  }

  updateUserQuery(label: string, template: string, templateId: string): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });
    const body = {
      label: label,
      query: template
    };

    return this.http.patch(this.anakonApiServiceBaseUrl + `/user-queries/${templateId}`, body, { headers: headers });
  }

  deleteUserQuery(templateId: string): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });
    return this.http.delete(this.anakonApiServiceBaseUrl + `/user-queries/` + templateId, { headers: headers });
  }

  getSavedQueries(): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });
    return this.http.get(this.anakonApiServiceBaseUrl + `/user-queries`, { headers: headers });
  }

  private createDfCondition(rule: MarcRule): any {
    let elasticField = `${rule.fullCode}.keyword`;
    let ruleInput = rule.input;
    if (rule.subfieldCode === 'ind_1' || rule.subfieldCode === 'ind_2') {
      ruleInput = '_' + ruleInput;
    }

    let condition: any;

    switch (rule.comparison) {
      case 'je rovno':
        condition = { wildcard: { [elasticField]: ruleInput } };
        break;
      // case 'obsahuje':
      //   condition = { wildcard: { [elasticField]: `*${ruleInput}*` } };
      //   break;
      // case 'začíná na':
      //   condition = { prefix: { [elasticField]: ruleInput } };
      //   break;
      // case 'končí na':
      //   condition = { wildcard: { [elasticField]: `*${ruleInput}` } };
      //   break;
      case 'existuje':
        condition = { exists: { field: elasticField } };
        break;
      case 'regEx':
        condition = {
          regexp: {
            [elasticField]: { value: ruleInput, flags: 'ALL' }
          }
        };
        break;
      case 'není rovno':
        condition = { bool: { must_not: { wildcard: { [elasticField]: ruleInput } } } };
        break;
      // case 'neobsahuje':
      //   condition = { bool: { must_not: { wildcard: { [elasticField]: `*${ruleInput}*` } } } };
      //   break;
      // case 'nezačíná na':
      //   condition = { bool: { must_not: { prefix: { [elasticField]: ruleInput } } } };
      //   break;
      // case 'nekončí na':
      //   condition = { bool: { must_not: { wildcard: { [elasticField]: `*${ruleInput}` } } } };
      //   break;
      case 'neexistuje':
        condition = { bool: { must_not: { exists: { field: elasticField } } } };
        break;
      case 'negRegEx':
        condition = {
          bool: {
            must_not: {
              regexp: {
                [elasticField]: { value: ruleInput, flags: 'ALL' }
              }
            }
          }
        };
        break;
      default:
        throw new Error(`Unsupported comparison: ${rule.comparison}`);
    }

    return condition;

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

    const isControlField = fullCode.startsWith('cf_');
    const isDataField = fullCode.startsWith('df_');

    const fieldParts = fullCode.split('.');
    const field = fieldParts[0];
    const subfieldCode = fieldParts[1];
    const fieldPath = `${field}.keyword`;

    const baseConditions: any[] = [{ match: { library } }];
    if (base !== '_all' && base !== '') {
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
        field: isDataField ? fullCode + '.keyword' : fieldPath,
        size: 20,
        order: { _count: 'desc' },
        ...(isDataField ? { include: `${searchRegex}.*` } : {})
      }
    };

    if (isDataField) {
      const nestedPath = `df_${field.split('_')[1]}`;
      body.aggs[nestedPath + '_nested'] = {
        nested: { path: nestedPath },
        aggs: {
          [fullCode]: termsAgg
        }
      };
    } else {
      body.aggs[field] = termsAgg;
    }

    return this.http.post<any>(`${this.anakonApiServiceBaseUrl}/search`, body, { headers }).pipe(
      map(response => {
        let buckets;

        if (isDataField) {
          const nestedPath = `df_${field.split('_')[1]}`;
          buckets = response.aggregations?.[nestedPath + '_nested']?.[fullCode]?.buckets;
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






}
