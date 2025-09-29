import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { MARCQuery, MARCGroup, MARCField, MarcRule } from '../models/marc-query.model';
import { AuthService } from './auth.service';
import { determineFieldType, extractFieldCode, extractSubfieldCode } from '../utils/marc-utils';
import { EnvironmentService } from './environment.service';
import { KrameriusQuery } from '../models/kramerius-query.model';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  anakonApiServiceBaseUrl = this.envService.get('anakonApiServiceBaseUrl');

  constructor(private envService: EnvironmentService, private http: HttpClient, private auth: AuthService) { }

  private buildMARCElasticSearchQuery(MARCQuery: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, searchAgg: boolean, limit: number, from: number, aggFields: MARCField[] = []): any {
    const libraryCondition = {
      match: { library: MARCQuery.library }
    };

    const mainMust: any = [libraryCondition]; // Přidání podmínky na library

    if (MARCQuery.base !== 'Všechny báze' && MARCQuery.base !== '') {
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

        console.log(determineFieldType(field.fieldCode));
        console.log(field.fieldCode);



        if (determineFieldType(field.fieldCode) === 'cf') {
          let elasticField = `cf_${field.fieldCode}.keyword`;

          if (field.fieldCode.toUpperCase() === 'LDR' || field.fieldCode.toUpperCase() === 'LEADER') {
            elasticField = 'leader.keyword';
          }

          const perRuleConds: any[] = [];

          field.rules.forEach(rule => {
            const fromTo = (rule.subfieldCode || '').split('-').map(s => parseInt(s, 10));
            const fromIndex = Number.isFinite(fromTo[0]) ? fromTo[0] : NaN;
            const toIndex = Number.isFinite(fromTo[1]) ? fromTo[1] : NaN;

            const makeRegexp = (raw: string) => {
              const term = (raw ?? '').trim().replace(/\*/g, '.*'); // podpora * → .*
              // jednoduché poskládání masky; pro pevné pozice se posuneme o fromIndex
              if (!isNaN(fromIndex)) {
                return `.{${fromIndex}}${term}.*`;
              }
              return `${term}.*`;
            };

            if (rule.expanded) {
              const variants = (rule.input || '')
                .split('\n')
                .map(v => v.trim())
                .filter(v => v !== '');

              if (variants.length === 0) {
                return;
              }

              const shouldConds = variants.map(val => ({
                regexp: { [elasticField]: { value: makeRegexp(val), flags: 'NONE' } }
              }));

              perRuleConds.push({
                bool: { should: shouldConds, minimum_should_match: 1 }
              });
            } else {
              const val = (rule.input ?? '').trim();
              // prázdná hodnota = existence/neexistence stejně jako u df řešíš v createDfCondition,
              // tady držme jednoduché chování: prázdno → žádná podmínka (nechce nic omezit)
              if (!val) return;

              perRuleConds.push({
                regexp: { [elasticField]: { value: makeRegexp(val), flags: 'NONE' } }
              });
            }
          });

          // pokud po filtraci nic nezbylo, neomezuj dotaz tímto polem
          if (perRuleConds.length === 0) {
            condition = { match_all: {} } as any; // neutral – dole se to přidá do skupiny, ale nic „nekazí“
          } else {
            condition = {
              bool: {
                must: perRuleConds  // pravidla v rámci CF pole = AND
              }
            };
          }
        }


        // else {
        //   field.rules.forEach(rule => {
        //     if (rule.expanded) {
        //       const inputs = rule.input.split('\n').filter(i => i.trim() !== '');
        //       inputs.forEach(val => {
        //         const newRule = { ...rule, input: val };
        //         nestedConditions.push(this.createDfCondition(newRule, field.fieldCode));
        //       });
        //     }
        //     else {
        //       nestedConditions.push(this.createDfCondition(rule, field.fieldCode));
        //     }
        //   })

        //   condition = {
        //     nested: {
        //       path: determineFieldType(field.fieldCode) + '_' + field.fieldCode,
        //       query: {
        //         bool: {
        //           must: nestedConditions
        //         }
        //       }
        //     }
        //   };
        // }
        else {
          const perRuleConds: any[] = [];

          field.rules.forEach(rule => {
            // expanded = OR uvnitř jednoho pravidla
            if (rule.expanded) {
              const variants = (rule.input || '')
                .split('\n')
                .map(v => v.trim())
                .filter(v => v !== '');

              if (variants.length === 0) {
                // nic nezadáno ⇒ neomezuj (nepřidávej podmínku)
                return;
              }

              const shouldConds = variants.map(val =>
                this.createDfCondition({ ...rule, input: val }, field.fieldCode)
              );

              perRuleConds.push({
                bool: { should: shouldConds, minimum_should_match: 1 }
              });
            } else {
              perRuleConds.push(this.createDfCondition(rule, field.fieldCode));
            }
          });

          condition = {
            nested: {
              path: determineFieldType(field.fieldCode) + '_' + field.fieldCode,
              query: {
                bool: {
                  must: perRuleConds  // jednotlivá pravidla uvnitř pole se ANDují jako dřív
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
      const elasticField = fieldType + '_' + fieldCode + (subfieldCode ? ('.' + subfieldCode) : '') + '.keyword';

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

    // let modifiedQuery = this.modifyQueryForSearch(query);

    const body = this.buildMARCElasticSearchQuery(query, sortField, sortOrder, searchAgg, size, from, aggRules);
    return this.http.post(this.anakonApiServiceBaseUrl + '/search', body, { headers: headers });
  }

  modifyQueryForSearch(query: MARCQuery): MARCQuery {
    // let ruleCounter = 0;
    // let fieldCounter = 0;

    // const modifiedGroups = query.groups.map(group => {
    //   const newFields: MARCField[] = [];

    //   for (const field of group.fields) {
    //     let expandedHandled = false;

    //     for (const rule of field.rules) {
    //       if (rule.expanded) {
    //         const values = rule.input
    //           .split('\n')
    //           .map(v => v.trim())
    //           .filter(v => v !== '');

    //         for (const value of values) {
    //           const newRule = new MarcRule(
    //             `mod-rule-${ruleCounter++}`,
    //             rule.subfieldCode,
    //             rule.comparison,
    //             value,
    //             rule.subfieldUserSelected,
    //             false
    //           );

    //           const newField = new MARCField(
    //             `mod-field-${fieldCounter++}`,
    //             field.fieldCode,
    //             field.fieldUserSelected,
    //             [newRule]
    //           );

    //           newFields.push(newField);
    //         }

    //         expandedHandled = true;
    //       }
    //     }

    //     if (!expandedHandled) {
    //       newFields.push(field);
    //     }
    //   }

    //   return new MARCGroup(group.id, newFields, group.operator);
    // });

    // return {
    //   ...query,
    //   groups: modifiedGroups,
    //   modifiedAfterSearch: true
    // };

    return {
      ...query,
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

  // getAutocompleteResults(
  //   searchTerm: string,
  //   library: string,
  //   base: string,
  //   fullCode: string
  // ): Observable<string[]> {
  //   const headers = new HttpHeaders({
  //     'Content-Type': 'application/json',
  //     'Authorization': 'Basic ' + this.getAuth()
  //   });


  //   const fieldType = determineFieldType(fullCode);

  //   const fieldParts = fullCode.split('.');
  //   const field = fieldParts[0];
  //   const subfieldCode = fieldParts[1];
  //   const fieldPath = `${fieldType}_${field}.keyword`;

  //   const baseConditions: any[] = [{ match: { library } }];
  //   if (base !== 'VŠE' && base !== '') {
  //     baseConditions.push({ match: { base } });
  //   }

  //   const query: any = {
  //     bool: {
  //       must: baseConditions
  //     }
  //   };

  //   const searchRegex = searchTerm.replace(/\*/g, '.*');

  //   if (fieldType === 'cf') {
  //     const fromIndex: number = NaN;
  //     const toIndex: number = NaN;
  //     if (subfieldCode) {
  //       const [fromIndex, toIndex] = subfieldCode.split('-').map(s => parseInt(s, 10));
  //     }

  //     let pattern = '';
  //     if (!isNaN(fromIndex) && isNaN(toIndex)) {
  //       pattern = `.{${fromIndex}}${searchRegex}.*`;
  //     } else if (!isNaN(fromIndex) && !isNaN(toIndex)) {
  //       const maxLength = toIndex - fromIndex + 1;
  //       const safeTerm = searchRegex.substring(0, maxLength);
  //       pattern = `.{${fromIndex}}${safeTerm}.*`;
  //     } else {
  //       pattern = `${searchRegex}.*`;
  //     }

  //     query.bool.must.push({
  //       regexp: {
  //         [fieldPath]: {
  //           value: pattern,
  //           flags: 'NONE'
  //         }
  //       }
  //     });
  //   }

  //   const body: any = {
  //     size: 0,
  //     query,
  //     aggs: {}
  //   };

  //   const termsAgg = {
  //     terms: {
  //       field: fieldType === 'df' ? 'df_' + fullCode + '.keyword' : fieldPath,
  //       size: 20,
  //       order: { _count: 'desc' },
  //       ...(fieldType === 'df' ? { include: `${searchRegex}.*` } : {})
  //     }
  //   };

  //   if (fieldType === 'df') {
  //     const nestedPath = `df_${field}`;
  //     body.aggs[nestedPath + '_nested'] = {
  //       nested: { path: nestedPath },
  //       aggs: {
  //         ['df_' + fullCode]: termsAgg
  //       }
  //     };
  //   } else {
  //     body.aggs[field] = termsAgg;
  //   }

  //   return this.http.post<any>(`${this.anakonApiServiceBaseUrl}/search`, body, { headers }).pipe(
  //     map(response => {
  //       let buckets;

  //       if (fieldType === 'df') {
  //         const nestedPath = `df_${field}`;
  //         buckets = response.aggregations?.[nestedPath + '_nested']?.['df_' + fullCode]?.buckets;
  //         return (buckets ?? []).map((b: any) => b.key);
  //       } else {
  //         buckets = response.aggregations?.[field]?.buckets;

  //         return (buckets ?? []).map((b: any) => {
  //           const val = b.key as string;

  //           if (!subfieldCode) return val;

  //           const [from, to] = subfieldCode.split('-').map(Number);

  //           if (!isNaN(from) && isNaN(to)) {
  //             return val.slice(from);
  //           }

  //           if (!isNaN(from) && !isNaN(to)) {
  //             return val.slice(from, to + 1);
  //           }

  //           return val;
  //         });
  //       }
  //     }),
  //     catchError(error => {
  //       console.error('Chyba při autocomplete dotazu:', error);
  //       return of([]);
  //     })
  //   );
  // }

  // getAutocompleteResults(
  //   searchTerm: string,
  //   library: string,
  //   base: string,
  //   fullCode: string
  // ): Observable<string[]> {
  //   const headers = new HttpHeaders({
  //     'Content-Type': 'application/json',
  //     'Authorization': 'Basic ' + this.getAuth()
  //   });

  //   const fieldType = determineFieldType(fullCode); // 'df' | 'cf'
  //   const [field, subfieldCode] = fullCode.split('.');
  //   const keywordField = `${fieldType}_${field}.keyword`;

  //   const baseMust: any[] = [{ match: { library } }];
  //   if (base !== 'VŠE' && base !== '') baseMust.push({ match: { base } });

  //   const query: any = { bool: { must: baseMust } };

  //   const searchRegex = (searchTerm || '').replace(/\*/g, '.*');

  //   // ---- helper pro parsing indexů ----
  //   const parseRange = (code?: string): { from: number, to: number } => {
  //     if (!code) return { from: NaN, to: NaN };
  //     const trimmed = code.trim();

  //     if (trimmed.includes('-')) {
  //       const [fs, ts] = trimmed.split('-');
  //       const from = Number.parseInt(fs, 10);
  //       const toNum = (ts ?? '').trim() === '' ? from : Number.parseInt(ts!, 10);
  //       return { from, to: Number.isFinite(toNum) ? toNum : from };
  //     } else {
  //       const idx = Number.parseInt(trimmed, 10);
  //       return { from: idx, to: idx };
  //     }
  //   };


  //   if (fieldType === 'cf') {
  //     const { from, to } = parseRange(subfieldCode);

  //     if (!Number.isNaN(from)) {
  //       const win = Math.max(1, (Number.isNaN(to) ? 1 : (to - from + 1)));
  //       const safe = (searchRegex || '').substring(0, win);
  //       const pattern = `.{${from}}${safe}.*`;

  //       query.bool.must.push({
  //         regexp: { [keywordField]: { value: pattern, flags: 'NONE' } }
  //       });
  //     }


  //     const aggs: any = {};
  //     if (!Number.isNaN(from)) {
  //       const win = Math.max(1, (Number.isNaN(to) ? 1 : (to - from + 1)));
  //       const includeRegex = searchRegex ? `${searchRegex.substring(0, win)}.*` : undefined;

  //       aggs[field] = {
  //         terms: {
  //           script: {
  //             lang: 'painless',
  //             source: `
  //         if (doc[params.f].size() == 0) return null;
  //         def vRaw = doc[params.f].value;
  //         String v = vRaw instanceof String ? (String)vRaw : vRaw.toString();

  //         int from = (int) params.from;
  //         int to   = (int) params.to;   // u jednoho indexu je to stejné jako from

  //         if (from < 0) from = 0;
  //         int len = v.length();
  //         if (from >= len) return null;

  //         int end;
  //         if (to >= 0) {
  //           int maxEnd = to + 1;        // inkluzivní -> exkluzivní
  //           end = (maxEnd < len) ? maxEnd : len;
  //         } else {
  //           end = len;
  //         }

  //         if (end <= from) return null;
  //         return v.substring(from, end);
  //       `,
  //             params: { f: keywordField, from, to }
  //           },
  //           size: 20,
  //           order: { _count: 'desc' },
  //           ...(includeRegex ? { include: includeRegex } : {})
  //         }
  //       };
  //     } else {
  //       aggs[field] = {
  //         terms: {
  //           field: keywordField,
  //           size: 20,
  //           order: { _count: 'desc' },
  //           ...(searchRegex ? { include: `${searchRegex}.*` } : {})
  //         }
  //       };
  //     }


  //     const body = { size: 0, query, aggs };

  //     return this.http.post<any>(`${this.anakonApiServiceBaseUrl}/search`, body, { headers }).pipe(
  //       map(res => {
  //         const buckets = res.aggregations?.[field]?.buckets ?? [];
  //         return buckets.map((b: any) => String(b.key));
  //       }),
  //       catchError(err => {
  //         console.error('Chyba při autocomplete dotazu (cf):', err);
  //         return of([]);
  //       })
  //     );
  //   }

  //   // ---- DATA FIELD (df) – beze změny: nested terms s include regexem ----
  //   const body: any = {
  //     size: 0,
  //     query,
  //     aggs: {}
  //   };

  //   const nestedPath = `df_${field}`;
  //   const dfTerms = {
  //     terms: {
  //       field: `df_${fullCode}.keyword`,
  //       size: 20,
  //       order: { _count: 'desc' },
  //       ...(searchRegex ? { include: `${searchRegex}.*` } : {})
  //     }
  //   };

  //   body.aggs[nestedPath + '_nested'] = {
  //     nested: { path: nestedPath },
  //     aggs: { ['df_' + fullCode]: dfTerms }
  //   };

  //   return this.http.post<any>(`${this.anakonApiServiceBaseUrl}/search`, body, { headers }).pipe(
  //     map(res => {
  //       const buckets = res.aggregations?.[nestedPath + '_nested']?.['df_' + fullCode]?.buckets ?? [];
  //       return buckets.map((b: any) => String(b.key));
  //     }),
  //     catchError(err => {
  //       console.error('Chyba při autocomplete dotazu (df):', err);
  //       return of([]);
  //     })
  //   );
  // }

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

    const fieldType = determineFieldType(fullCode);
    const [field, subfieldCode] = fullCode.split('.');
    const keywordField = `${fieldType}_${field}.keyword`;

    // 1) FILTER kontext + term na .keyword ⇒ lépe se cachuje
    const filters: any[] = [{ term: { 'library.keyword': library } }];
    if (base && base !== 'Všechny báze') filters.push({ term: { 'base.keyword': base } });

    const query: any = { bool: { filter: filters } };

    const searchRegex = (searchTerm || '').replace(/\*/g, '.*');

    const parseRange = (code?: string): { from: number, to: number } => {
      if (!code) return { from: NaN, to: NaN };
      const trimmed = code.trim();
      if (trimmed.includes('-')) {
        const [fs, ts] = trimmed.split('-');
        const from = Number.parseInt(fs, 10);
        const toNum = (ts ?? '').trim() === '' ? from : Number.parseInt(ts!, 10);
        return { from, to: Number.isFinite(toNum) ? toNum : from };
      } else {
        const idx = Number.parseInt(trimmed, 10);
        return { from: idx, to: idx }; // jeden index
      }
    };

    // --- CONTROL FIELD (cf) ---
    if (fieldType === 'cf') {
      const { from, to } = parseRange(subfieldCode);

      // DŮLEŽITÉ: Regexp filtr přidej jen pokud uživatel zadal aspoň 2 znaky
      // (pro 0–1 znak je levnější nechat to jen na agregaci s include).
      if (!Number.isNaN(from) && searchTerm && searchTerm.trim().length >= 2) {
        const win = Math.max(1, (Number.isNaN(to) ? 1 : (to - from + 1)));
        const safe = searchRegex.substring(0, win);
        const pattern = `.{${from}}${safe}.*`;
        query.bool.filter.push({ regexp: { [keywordField]: { value: pattern, flags: 'NONE' } } });
      }

      // sampler + terms nad SUBSTRINGEM (Painless) + include jako prefix filtr
      const win = !Number.isNaN(from) ? Math.max(1, (Number.isNaN(to) ? 1 : (to - from + 1))) : undefined;
      const includeRegex = (searchRegex && win) ? `${searchRegex.substring(0, win)}.*` : (searchRegex ? `${searchRegex}.*` : undefined);

      const sampleAgg: any = {
        sampler: { shard_size: 5000 }, // zmenši/zkus 2000–10000 dle dat
        aggs: {}
      };

      if (!Number.isNaN(from)) {
        sampleAgg.aggs[field] = {
          terms: {
            script: {
              lang: 'painless',
              source: `
                if (doc[params.f].size() == 0) return null;
                def vRaw = doc[params.f].value;
                String v = vRaw instanceof String ? (String)vRaw : vRaw.toString();
                int from = (int) params.from;
                int to   = (int) params.to;
                if (from < 0) from = 0;
                int len = v.length();
                if (from >= len) return null;
                int end;
                if (to >= 0) {
                  int maxEnd = to + 1;
                  end = (maxEnd < len) ? maxEnd : len;
                } else {
                  end = len;
                }
                if (end <= from) return null;
                return v.substring(from, end);
              `,
              params: { f: keywordField, from, to }
            },
            size: 20,
            shard_size: 200,                // menší kandidátů na shard
            order: { _count: 'desc' },
            ...(includeRegex ? { include: includeRegex } : {})
          }
        };
      } else {
        sampleAgg.aggs[field] = {
          terms: {
            field: keywordField,
            size: 20,
            shard_size: 200,
            order: { _count: 'desc' },
            ...(searchRegex ? { include: `${searchRegex}.*` } : {})
          }
        };
      }

      const body = { size: 0, query, aggs: { sample: sampleAgg } };

      return this.http.post<any>(
        `${this.anakonApiServiceBaseUrl}/search`,
        body,
        { headers }
      ).pipe(
        map(res => {
          const buckets = res.aggregations?.sample?.[field]?.buckets ?? [];
          return buckets.map((b: any) => String(b.key));
        }),
        catchError(err => {
          console.error('Chyba při autocomplete dotazu (cf):', err);
          return of([]);
        })
      );
    }

    // --- DATA FIELD (df) ---
    const nestedPath = `df_${field}`;
    const kw = `df_${fullCode}.keyword`;

    // Pokud je něco napsáno, přidej nested wildcard do QUERY (case-insensitive)
    const term = (searchTerm || '').trim();
    if (term) {
      query.bool.filter.push({
        nested: {
          path: nestedPath,
          query: {
            wildcard: {
              [kw]: { value: `${term}*`, case_insensitive: true }
            }
          }
        }
      });
    }

    const dfTerms = {
      terms: {
        field: kw,
        size: 20,
        shard_size: 500,
        order: { _count: 'desc' }
      }
    };

    const body = {
      size: 0,
      query,
      aggs: {
        sample: {
          sampler: { shard_size: 5000 },
          aggs: {
            [nestedPath + '_nested']: {
              nested: { path: nestedPath },
              aggs: { ['df_' + fullCode]: dfTerms }
            }
          }
        }
      }
    };

    return this.http.post<any>(
      `${this.anakonApiServiceBaseUrl}/search`,
      body,
      { headers }
    ).pipe(
      map(res => {
        const buckets = res.aggregations?.sample?.[nestedPath + '_nested']?.['df_' + fullCode]?.buckets ?? [];
        return buckets.map((b: any) => String(b.key));
      }),
      catchError(err => {
        console.error('Chyba při autocomplete dotazu (df):', err);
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

  getSavedQueries(): Observable<any[]> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });

    return this.http.get<any[]>(this.anakonApiServiceBaseUrl + `/user-queries`, { headers }).pipe(
      map(queries =>
        queries.map(q => {
          const rawLabel = q.label || '';
          const idx = rawLabel.indexOf('::');
          const type = idx !== -1 ? rawLabel.substring(0, idx) : '';
          const cleanLabel = idx !== -1 ? rawLabel.substring(idx + 2) : rawLabel;

          return {
            id: q.id,
            created: q.created,
            lastModified: q.lastModified,
            type,
            label: cleanLabel,
            query: typeof q.query === 'string' ? JSON.parse(q.query) : q.query
          };
        })
      )
    );
  }


  saveQuery(label: string, type: 'marc' | 'kramerius', query: MARCQuery | KrameriusQuery) {
    const labelWithType = type + '::' + label;
    return this.post('/user-queries', {
      label: labelWithType,
      query: JSON.stringify(query)
    });
  }

  updateQuery(id: string, label: string, type: 'marc' | 'kramerius', query: MARCQuery | KrameriusQuery) {
    const labelWithType = type + '::' + label;
    return this.patch(`/user-queries/${id}`, {
      label: labelWithType,
      query: JSON.stringify(query)
    });
  }

  deleteQuery(id: string) {
    return this.del(`/user-queries/${id}`);
  }

  searchAllAuthorsStartWithQuery(prefix: string, size = 50) {
    if (!prefix) {
      throw new Error('prefix is required');
    }

    const value = `${prefix}*`; // začíná na prefix (bez ^)

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });

    const body = {
      size,
      query: {
        bool: {
          // musí existovat aspoň jeden autor
          filter: [
            {
              nested: {
                path: 'df_100',
                query: { exists: { field: 'df_100.a.keyword' } }
              }
            }
          ],
          // vyřaď záznamy, kde existuje NĚJAKÝ autor,
          // jehož jméno NEzačíná na prefix (tj. neodpovídá wildcardu)
          must_not: [
            {
              nested: {
                path: 'df_100',
                query: {
                  bool: {
                    must: [
                      { exists: { field: 'df_100.a.keyword' } }
                    ],
                    must_not: [
                      {
                        wildcard: {
                          'df_100.a.keyword': {
                            value,                 // např. "J*"
                            case_insensitive: true // klíčové pro "J/j"
                          }
                        }
                      }
                    ]
                  }
                }
              }
            }
          ]
        }
      }
    };

    return this.http.post<any>(
      `${this.anakonApiServiceBaseUrl}/search`,
      body,
      { headers }
    ).subscribe(res => console.log(res));
  }


  searchAuthorsExactlyTwoStartWithJ(prefix: string = 'A', size = 50) {
    if (!prefix) {
      throw new Error('prefix is required');
    }

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });

    const body = {
      size,
      track_total_hits: true,
      query: {
        script: {
          script: {
            lang: 'painless',
            params: { pfx: prefix },
            source: `
              def names = doc['df_100.a.keyword'];
              if (names == null || names.size() != 2) return false;
  
              String p = params.pfx.toUpperCase();
              for (int i = 0; i < names.size(); i++) {
                def v = names.get(i);
                if (v == null) return false;
                String s = v.value;
                if (s == null) return false;
                if (!s.toUpperCase().startsWith(p)) return false;
              }
              return true;
            `
          }
        }
      }
    };

    return this.http.post<any>(
      `${this.anakonApiServiceBaseUrl}/search`,
      body,
      { headers }
    ).subscribe(res => console.log(res));
  }

  searchDocsWithExactlyTwoDf100(size = 50) {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });

    const body = {
      size,
      track_total_hits: true,
      // Vypočítáme si za běhu počet položek df_100 a uložíme do runtime pole df100_count
      runtime_mappings: {
        df100_count: {
          type: 'long',
          script: {
            lang: 'painless',
            source: `def s = params._source;
                     if (s == null) { emit(0); return; }
                     def arr = s['df_100'];
                     emit(arr == null ? 0 : arr.size());`
          }
        }
      },
      // A pak jen vyfiltrujeme přesně dva
      query: {
        term: { df100_count: 2 }
      }
    };

    return this.http.post<any>(
      `${this.anakonApiServiceBaseUrl}/search`,
      body,
      { headers }
    ).subscribe(res => console.log(res));
  }





}





