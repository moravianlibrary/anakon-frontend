import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MARCQuery, MARCGroup } from '../models/marc-rule.model';


@Injectable({
  providedIn: 'root'
})
export class ApiService {

  apiMarcUrl = 'http://kstats.trinera.cloud:9200/anakon_test_1/_search';

  constructor(private http: HttpClient) { }

  private buildMARCElasticSearchQuery(query: MARCQuery, base: string): any {
    const must: any[] = [];
    const mustNot: any[] = [];
    const should: any[] = [];

    const baseCondition = {
      match: { base: base }
    };
    must.push(baseCondition);

    query.groups.forEach((group: MARCGroup) => {
      const groupConditions: any[] = group.rules.map(rule => {
        const [fieldCode, subfieldCode] = rule.field.code.split('$');
        const elasticField = `df_${fieldCode}.${subfieldCode}`;

        let condition: any;

        switch (rule.comparison) {
          case 'je rovno':
            condition = {
              query_string: {
                default_field: elasticField,
                query: rule.input
              }
            };
            break;
          case 'obsahuje':
            condition = {
              query_string: {
                default_field: elasticField,
                query: `*${rule.input}*`
              }
            };
            break;
          case 'začíná na':
            condition = {
              query_string: {
                default_field: elasticField,
                query: `${rule.input}*`
              }
            };
            break;
          case 'končí na':
            condition = {
              query_string: {
                default_field: elasticField,
                query: `*${rule.input}`
              }
            };
            break;
          case 'existuje':
            condition = { exists: { field: elasticField } };
            break;
          case 'regEx':
            condition = {
              query_string: {
                default_field: elasticField,
                query: `/${rule.input}/`
              }
            };
            break;
          case 'není rovno':
            condition = { term: { [elasticField]: rule.input } };
            mustNot.push(condition);
            return null;
          case 'neobsahuje':
            condition = {
              query_string: {
                default_field: elasticField,
                query: `*${rule.input}*`
              }
            };
            mustNot.push(condition);
            return null;
          case 'nezačíná na':
            condition = {
              query_string: {
                default_field: elasticField,
                query: `${rule.input}*`
              }
            };
            mustNot.push(condition);
            return null;
          case 'nekončí na':
            condition = {
              query_string: {
                default_field: elasticField,
                query: `*${rule.input}`
              }
            };
            mustNot.push(condition);
            return null;
          case 'neexistuje':
            condition = { exists: { field: elasticField } };
            mustNot.push(condition);
            return null;
          case 'negRegEx':
            condition = {
              query_string: {
                default_field: elasticField,
                query: `/${rule.input}/`
              }
            };
            mustNot.push(condition);
            return null;
          default:
            condition = {
              query_string: {
                default_field: elasticField,
                query: `*${rule.input}*`
              }
            };
        }

        return condition;
      }).filter(Boolean);

      if (!group.operator || group.rules.length === 1) {
        must.push(...groupConditions);
      } else {
        if (group.operator === 'AND') {
          must.push(...groupConditions);
        } else if (group.operator === 'OR') {
          should.push(...groupConditions);
        }
      }
    });

    return {
      size: 1000,
      query: {
        bool: {
          must: must.length > 0 ? must : undefined,
          should: should.length > 0 ? should : undefined,
          must_not: mustNot.length > 0 ? mustNot : undefined,
          minimum_should_match: should.length > 0 ? 1 : undefined
        }
      }
    };
  }

  search(query: MARCQuery, base: string): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + btoa('elastic:PWxBryKKc62AtypdjUws')
    });
    console.log(query);

    const body = this.buildMARCElasticSearchQuery(query, base);
    console.log(body);

    return this.http.post(this.apiMarcUrl, body, { headers: headers });
  }
}
