import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MARCQuery, MARCGroup, MARCRule } from '../models/marc-query.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  apiMarcUrl = 'http://kstats.trinera.cloud:9200/anakon_test_3';
  apiAnakonUrl = `https://api.anakon.trinera.cloud/api/v2`;

  constructor(private http: HttpClient, private auth: AuthService) { }

  private buildMARCElasticSearchQuery(MARCQuery: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, baseRule: MARCRule | undefined, limit: number, from: number): any {
    const baseCondition = {
      match: { base: MARCQuery.base }
    };

    const mainMust: any = [baseCondition]; // Přidání podmínky na bazi

    if (baseRule) {
      mainMust.push({ match: { [`${baseRule.field.fullCode}.keyword`]: baseRule.input } });
    }

    const queryMustShould: any[] = []; // Operator na úrovni query (AND/OR)

    MARCQuery.groups.forEach((group: MARCGroup, index: number) => {
      const groupConditions: any[] = [];

      group.rules.forEach(rule => {

        let condition: any;

        if (rule.field.type === 'cf') {
          console.log(rule);


          const adjustedIndexFrom = (Number(rule.indexFrom) - 1);
          const elasticField = `${rule.field.fullCode}.keyword`;
          condition = {
            regexp: {
              [elasticField]: { value: `.{${adjustedIndexFrom}}${rule.input}.*`, flags: 'NONE' }
            }
          };
        }

        else {
          const elasticField = `${rule.field.fullCode}.keyword`;

          switch (rule.comparison) {
            case 'je rovno':
              condition = { term: { [elasticField]: rule.input } };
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
              condition = { term: { [elasticField]: rule.input } };
              groupConditions.push({ bool: { must_not: condition } });
              return;
            case 'neobsahuje':
              condition = { wildcard: { [elasticField]: `*${rule.input}*` } };
              groupConditions.push({ bool: { must_not: condition } });
              return;
            case 'nezačíná na':
              condition = { prefix: { [elasticField]: rule.input } };
              groupConditions.push({ bool: { must_not: condition } });
              return;
            case 'nekončí na':
              condition = { wildcard: { [elasticField]: `*${rule.input}` } };
              groupConditions.push({ bool: { must_not: condition } });
              return;
            case 'neexistuje':
              condition = { exists: { field: elasticField } };
              groupConditions.push({ bool: { must_not: condition } });
              return;
            case 'negRegEx':
              condition = {
                regexp: {
                  [elasticField]: { value: rule.input, flags: 'ALL' }
                }
              };
              groupConditions.push({ bool: { must_not: condition } });
              return;
          }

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

    if (MARCQuery.aggregation) {
      const elasticField = `${MARCQuery.aggregation.fullCode}.keyword`;

      aggregations['fieldCounts'] = {
        terms: {
          field: elasticField,
          size: 100,
          ...(sortField && sortOrder ? { order: { [sortField]: sortOrder } } : {})
        }
      };
    }

    const size = MARCQuery.aggregation ? 0 : limit;

    return {
      size: size,
      from: from,
      query: {
        bool: {
          must: mainMust
        }
      },
      aggs: Object.keys(aggregations).length ? aggregations : undefined,
      sort: !MARCQuery.aggregation && sortField && sortOrder ? [{ [`${sortField}.keyword`]: sortOrder }] : undefined
    };
  }

  search(query: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, baseRule: MARCRule | undefined, size: number, from: number): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + btoa('elastic:PWxBryKKc62AtypdjUws')
    });

    const body = this.buildMARCElasticSearchQuery(query, sortField, sortOrder, baseRule, size, from);
    return this.http.post(this.apiMarcUrl + '/_search', body, { headers: headers });
  }

  saveQuery(label: string, query: string): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + btoa(this.auth.getCredentials())
    });
    const body = {
      label: label,
      query: query
    }
    return this.http.post(this.apiAnakonUrl + `/user-queries`, body, { headers: headers });
  }

  getSavedQueries(): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + btoa(this.auth.getCredentials())
    });
    return this.http.get(this.apiAnakonUrl + `/user-queries`, { headers: headers });
  }
}






