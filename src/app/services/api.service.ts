import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MARCQuery, MARCGroup, MARCRule } from '../models/marc-rule.model';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  apiMarcUrl = 'http://kstats.trinera.cloud:9200/anakon_test_2/_search';

  constructor(private http: HttpClient) { }

  private buildMARCElasticSearchQuery(MARCQuery: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined): any {
    const baseCondition = {
      match: { base: MARCQuery.base }
    };

    const mainMust: any = [baseCondition]; // Přidání podmínky na bazi


    const queryMustShould: any[] = []; // Operator na úrovni query (AND/OR)

    MARCQuery.groups.forEach((group: MARCGroup, index: number) => {
      const groupConditions: any[] = [];

      group.rules.forEach(rule => {
        const [fieldCode, subfieldCode] = rule.field.code.split('$');
        const elasticField = `df_${fieldCode}.${subfieldCode}.keyword`;

        let condition: any;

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

    const sort: any[] = [];
    if (sortField && sortOrder) {
      const keywordField = `${sortField}.keyword`;
      sort.push({ [keywordField]: sortOrder });
    }

    return {
      size: 500,
      query: {
        bool: {
          must: mainMust
        }
      },
      sort: sort
    };
  }




  search(query: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + btoa('elastic:PWxBryKKc62AtypdjUws')
    });

    const body = this.buildMARCElasticSearchQuery(query, sortField, sortOrder);
    return this.http.post(this.apiMarcUrl, body, { headers: headers });
  }
}






