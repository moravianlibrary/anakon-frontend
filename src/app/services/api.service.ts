import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { MARCQuery, MARCGroup, MARCRule, MARCField } from '../models/marc-query.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  apiAnakonUrl = `https://api.anakon.trinera.cloud/api/v3`;
  es8Url = `https://es8.trinera.cloud/anakon_test_5`;

  // apiAnakonUrl = 'https://es8.trinera.cloud/anakon_test_5';

  constructor(private http: HttpClient, private auth: AuthService) { }

  private buildMARCElasticSearchQuery(MARCQuery: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, searchAgg: boolean, limit: number, from: number, aggRules: MARCRule[] = []): any {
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

    if (!searchAgg && aggRules.length > 0) {
      for (let aggRule of aggRules) {
        let condition = this.createDfCondition(aggRule);
        mainMust.push(condition);
      }
    }

    const queryMustShould: any[] = []; // Operator na úrovni query (AND/OR)

    MARCQuery.groups.forEach((group: MARCGroup, index: number) => {
      const groupConditions: any[] = [];

      group.rules.forEach(rule => {

        let condition: any;

        if (rule.field.type === 'cf') {

          const adjustedIndexFrom = (Number(rule.indexFrom));
          const elasticField = `cf_${rule.field.fieldCode}.keyword`;
          condition = {
            regexp: {
              [elasticField]: { value: `.{${adjustedIndexFrom}}${rule.input}.*`, flags: 'NONE' }
            }
          };
        }

        else {

          condition = this.createDfCondition(rule);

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

      MARCQuery.aggregations.forEach((aggregation: MARCField, index: number) => {
        const elasticField = `${aggregation.fullCode}.keyword`;
        const nestedPath = `df_${aggregation.fieldCode}`;

        if (index === 0) {
          // První úroveň agregace
          const currentAgg = {
            nested: { path: nestedPath },
            aggs: {
              [`${aggregation.fullCode}_terms`]: {
                terms: {
                  field: elasticField,
                  missing: "N/A",
                  size: limit
                }
              }
            }
          };
          aggregations[`${aggregation.fullCode}_nested`] = currentAgg;
          lastAgg = aggregations[`${aggregation.fullCode}_nested`].aggs;
        } else {
          // Další úroveň agregace
          const currentAgg = {
            nested: { path: nestedPath },
            aggs: {
              [`${aggregation.fullCode}_terms`]: {
                terms: {
                  field: elasticField,
                  missing: "N/A"
                }
              }
            }
          };
          lastAgg.aggs = lastAgg.aggs || {};
          lastAgg.aggs[`${aggregation.fullCode}_nested`] = currentAgg;
          lastAgg = lastAgg.aggs[`${aggregation.fullCode}_nested`].aggs;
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

  search(query: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, searchAgg: boolean, size: number, from: number, aggRules: MARCRule[] = []): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });

    const body = this.buildMARCElasticSearchQuery(query, sortField, sortOrder, searchAgg, size, from, aggRules);
    return this.http.post(this.apiAnakonUrl + '/search', body, { headers: headers });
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
    return this.http.post(this.apiAnakonUrl + `/user-queries`, body, { headers: headers });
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

    return this.http.patch(this.apiAnakonUrl + `/user-queries/${templateId}`, body, { headers: headers });
  }

  deleteUserQuery(templateId: string): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });
    return this.http.delete(this.apiAnakonUrl + `/user-queries/` + templateId, { headers: headers });
  }

  getSavedQueries(): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + this.getAuth()
    });
    return this.http.get(this.apiAnakonUrl + `/user-queries`, { headers: headers });
  }

  private createDfCondition(rule: MARCRule): any {
    const elasticField = `${rule.field.fullCode}.keyword`;
    const nestedPath = `${'df_' + rule.field.fieldCode}`;

    let condition: any;

    switch (rule.comparison) {
      case 'je rovno':
        condition = { match_phrase: { [elasticField]: rule.input } };
        break;
      case 'obsahuje':
        condition = { wildcard: { [elasticField]: `*${rule.input}*` } };
        break;
      case 'začíná na':
        condition = { prefix: { [elasticField]: rule.input } };
        break;
      case 'končí na':
        condition = { wildcard: { [elasticField]: `*${rule.input}` } };
        break;
      case 'existuje':
        condition = { exists: { field: elasticField } };
        break;
      case 'regEx':
        condition = {
          regexp: {
            [elasticField]: { value: rule.input, flags: 'ALL' }
          }
        };
        break;
      case 'není rovno':
        condition = { bool: { must_not: { match_phrase: { [elasticField]: rule.input } } } };
        break;
      case 'neobsahuje':
        condition = { bool: { must_not: { wildcard: { [elasticField]: `*${rule.input}*` } } } };
        break;
      case 'nezačíná na':
        condition = { bool: { must_not: { prefix: { [elasticField]: rule.input } } } };
        break;
      case 'nekončí na':
        condition = { bool: { must_not: { wildcard: { [elasticField]: `*${rule.input}` } } } };
        break;
      case 'neexistuje':
        condition = { bool: { must_not: { exists: { field: elasticField } } } };
        break;
      case 'negRegEx':
        condition = {
          bool: {
            must_not: {
              regexp: {
                [elasticField]: { value: rule.input, flags: 'ALL' }
              }
            }
          }
        };
        break;
      default:
        throw new Error(`Unsupported comparison: ${rule.comparison}`);
    }

    return {
      nested: {
        path: nestedPath,
        query: {
          bool: {
            must: [condition]
          }
        }
      }
    };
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

    return this.http.post<any>(`${this.apiAnakonUrl}/search`, body, { headers }).pipe(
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


}
