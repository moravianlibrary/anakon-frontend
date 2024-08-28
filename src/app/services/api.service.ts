import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MARCQuery, MARCGroup } from '../models/marc-rule.model';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  apiMarcUrl = 'http://kstats.trinera.cloud:9200/anakon_test_2/_search';

  constructor(private http: HttpClient) { }

  private buildMARCElasticSearchQuery(query: MARCQuery, base: string): any {
    const must: any[] = [];
    const mustNot: any[] = [];
    const should: any[] = [];

    const baseCondition = {
      match: { base: base }
    };
    must.push(baseCondition);

    const groupQueries = query.groups.map((group: MARCGroup) => {
      const groupMust: any[] = [];
      const groupShould: any[] = [];

      group.rules.forEach(rule => {
        const [fieldCode, subfieldCode] = rule.field.code.split('$');
        const elasticField = `df_${fieldCode}.${subfieldCode}.keyword`;

        let condition: any;

        switch (rule.comparison) {
          case 'je rovno':
            condition = {
              term: {
                [elasticField]: rule.input
              }
            };
            break;

          case 'obsahuje':
            condition = {
              wildcard: {
                [elasticField]: `*${rule.input}*`
              }
            };
            break;

          case 'začíná na':
            condition = {
              prefix: {
                [elasticField]: rule.input
              }
            };
            break;

          case 'končí na':
            condition = {
              wildcard: {
                [elasticField]: `*${rule.input}`
              }
            };
            break;

          case 'existuje':
            condition = { exists: { field: elasticField } };
            break;

          case 'regEx':
            condition = {
              regexp: {
                [elasticField]: rule.input
              }
            };
            break;

          case 'není rovno':
            condition = { term: { [elasticField]: rule.input } };
            mustNot.push(condition);
            return;  // return null equivalent here

          case 'neobsahuje':
            condition = {
              wildcard: {
                [elasticField]: `*${rule.input}*`
              }
            };
            mustNot.push(condition);
            return;  // return null equivalent here

          case 'nezačíná na':
            condition = {
              prefix: {
                [elasticField]: rule.input
              }
            };
            mustNot.push(condition);
            return;  // return null equivalent here

          case 'nekončí na':
            condition = {
              wildcard: {
                [elasticField]: `*${rule.input}`
              }
            };
            mustNot.push(condition);
            return;  // return null equivalent here

          case 'neexistuje':
            condition = { exists: { field: elasticField } };
            mustNot.push(condition);
            return;  // return null equivalent here

          case 'negRegEx':
            condition = {
              regexp: {
                [elasticField]: rule.input
              }
            };
            mustNot.push(condition);
            return;  // return null equivalent here

          default:
            // Default to wildcard for general queries
            condition = {
              wildcard: {
                [elasticField]: `*${rule.input}*`
              }
            };
        }

        if (!group.operator || group.operator === 'AND') {
          groupMust.push(condition);
        } else if (group.operator === 'OR') {
          groupShould.push(condition);
        }
      });

      if (group.operator === 'OR') {
        return { bool: { should: groupShould, minimum_should_match: 1 } };
      } else {
        return { bool: { must: groupMust } };
      }
    });

    if (query.operator === 'OR') {
      should.push(...groupQueries);
    } else {
      must.push(...groupQueries);
    }

    // Return the full Elasticsearch query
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

