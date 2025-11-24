import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { MARCQuery, MARCGroup, MARCField, MarcRule } from '../models/marc-query.model';
import { determineFieldType, extractFieldCode, extractSubfieldCode, parseRange } from '../utils/marc-utils';
import { CoreApiService } from './core-api.service';

@Injectable({
  providedIn: 'root'
})
export class MarcApiService {

  constructor(private coreApi: CoreApiService, private http: HttpClient) { }

  search(query: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, searchAgg: boolean, size: number, from: number, aggRules: MARCField[] = []): Observable<any> {
    const headers = this.coreApi.authHeader;

    const body = this.buildMARCElasticSearchQuery(query, sortField, sortOrder, searchAgg, size, from, aggRules);
    return this.http.post(this.coreApi.baseUrl + '/search', body, { headers: headers });
  }

  private buildMARCElasticSearchQuery(
    query: MARCQuery,
    sortField: string | undefined,
    sortOrder: 'asc' | 'desc' | undefined,
    searchAgg: boolean,
    limit: number,
    from: number,
    aggFields: MARCField[] = []
  ): any {
    const mainMust: any[] = [{ term: { 'library.keyword': query.library.toLowerCase() } }];

    const normalizedBase = MARCQuery.normalizeBase(query.base);
    if (normalizedBase && normalizedBase !== 'ALL') {
      mainMust.push({ term: { 'base.keyword': query.base } });
    }

    const countQuantQuery = this.buildCountQuantifierQueryIfSimple(
      query,
      sortField,
      sortOrder,
      searchAgg,
      limit,
      from,
      aggFields
    );
    if (countQuantQuery) {
      return countQuantQuery;
    }

    // agregace 
    if (!searchAgg && aggFields.length > 0) {
      aggFields.forEach(field => {
        const perRuleConds: any[] = [];

        const ft = determineFieldType(field.fieldCode);
        const builder =
          ft === 'df'
            ? this.createDfCondition.bind(this)
            : this.createCfCondition.bind(this);

        field.rules.forEach(rule => {
          perRuleConds.push(builder(rule, field.fieldCode));
        });

        const node = this.nodeForField(field.fieldCode, perRuleConds);
        if (node) mainMust.push(node);
      });
    }

    const queryMustShould: any[] = []; // query.operator 

    // skupiny/podmínky
    query.groups.forEach((group: MARCGroup) => {
      const groupConditions: any[] = [];

      const pushFieldConds = (fieldCode: string, musts: any[]) => {
        if (!musts.length) return;
        const fieldType = determineFieldType(fieldCode);
        const condNode =
          fieldType === 'df'
            ? { nested: { path: `${fieldType}_${fieldCode}`, query: { bool: { must: musts } } } }
            : { bool: { must: musts } };

        if (group.operator === 'AND' || group.operator === 'OR') {
          groupConditions.push(condNode);
        } else if (group.operator === undefined) {
          if (query.operator !== undefined) queryMustShould.push(condNode);
          else mainMust.push(condNode);
        }
      };

      group.fields.forEach(field => {
        const fieldType = determineFieldType(field.fieldCode);

        // CF
        if (fieldType === 'cf') {
          const perRuleConds: any[] = [];

          field.rules.forEach(rule => {
            if (rule.expanded) {
              const variants = (rule.input || '').split('\n').map(v => v.trim()).filter(Boolean);
              if (variants.length === 0) {
                // expanded bez variant = chovej se jako prázdný vstup (existuje/neexistuje)
                perRuleConds.push(this.createCfCondition({ ...rule, input: '' } as MarcRule, field.fieldCode));
              } else {
                // více variant => OR (should); respektuj comparison tím, že NOT aplikujeme nad celým should
                const qs = variants.map(v => this.createCfCondition({ ...rule, input: v } as MarcRule, field.fieldCode));
                const node = { bool: { should: qs, minimum_should_match: 1 } };
                if (rule.comparison === 'equals') {
                  perRuleConds.push(node);
                } else {
                  perRuleConds.push({ bool: { must_not: [node] } });
                }
              }
            } else {
              perRuleConds.push(this.createCfCondition(rule, field.fieldCode));
            }
          });

          if (perRuleConds.length === 1) {
            this.pushNode(group, query, perRuleConds[0], mainMust, groupConditions, queryMustShould);
          } else if (perRuleConds.length > 1) {
            this.pushNode(group, query, { bool: { must: perRuleConds } }, mainMust, groupConditions, queryMustShould);
          }

        }
        else {
          // DF
          const perRuleConds: any[] = [];
          const extraTopLevelConds: any[] = [];

          field.rules.forEach(rule => {
            if (rule.expanded) {
              const variants = (rule.input || '').split('\n').map(v => v.trim()).filter(v => v !== '');
              if (variants.length === 0) {
                const nestedPath = `df_${field.fieldCode}`;
                const sub = (rule.subfieldCode || '').trim();

                if (!sub) {
                  const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };
                  if (rule.comparison === 'equals') {
                    this.pushNode(group, query, existsAny, mainMust, groupConditions, queryMustShould);
                  } else {
                    const notExistsAny = { bool: { must_not: [existsAny] } };
                    this.pushNode(group, query, notExistsAny, mainMust, groupConditions, queryMustShould);
                  }
                } else {
                  // top-level must_not (mimo nested obálku)
                  const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };
                  extraTopLevelConds.push({ bool: { must_not: [existsAny] } });
                }
                return;
              }

              const shouldConds = variants.map(val => this.createDfCondition({ ...rule, input: val }, field.fieldCode));
              perRuleConds.push({ bool: { should: shouldConds, minimum_should_match: 1 } });

            } else {
              const raw = (rule.input ?? '').trim();

              if (!raw) {
                const nestedPath = `df_${field.fieldCode}`;
                const sub = (rule.subfieldCode || '').trim();

                if (!sub) {
                  const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };
                  if (rule.comparison === 'equals') {
                    this.pushNode(group, query, existsAny, mainMust, groupConditions, queryMustShould);
                  } else {
                    const notExistsAny = { bool: { must_not: [existsAny] } };
                    this.pushNode(group, query, notExistsAny, mainMust, groupConditions, queryMustShould);
                  }
                } else {
                  const fieldPath = `df_${field.fieldCode}.${sub}.keyword`;
                  if (rule.comparison === 'equals') {
                    perRuleConds.push({ exists: { field: fieldPath } });
                  } else {
                    extraTopLevelConds.push({
                      bool: { must_not: [{ nested: { path: nestedPath, query: { exists: { field: fieldPath } } } }] }
                    });
                  }
                }
                return;
              }

              perRuleConds.push(this.createDfCondition(rule, field.fieldCode));
            }
          });

          const node = this.nodeForField(field.fieldCode, perRuleConds);
          if (node) this.pushNode(group, query, node, mainMust, groupConditions, queryMustShould);

          // top-level not-exists (pro prázdný input + not-equals)
          for (const topCond of extraTopLevelConds) {
            this.pushNode(group, query, topCond, mainMust, groupConditions, queryMustShould);
          }
        }
      });

      // uzavření skupiny AND/OR
      if (group.operator === 'AND') {
        const node = { bool: { must: groupConditions } };
        if (query.operator !== undefined) queryMustShould.push(node);
        else mainMust.push(node);
      } else if (group.operator === 'OR') {
        const node = { bool: { should: groupConditions, minimum_should_match: 1 } };
        if (query.operator !== undefined) queryMustShould.push(node);
        else mainMust.push(node);
      }

    });

    // uzavření query-level AND/OR
    if (query.operator === 'AND') {
      mainMust.push({ bool: { must: queryMustShould } });
    } else if (query.operator === 'OR') {
      mainMust.push({ bool: { should: queryMustShould, minimum_should_match: 1 } });
    }

    const aggs = this.buildAggs(query, limit, searchAgg);
    const sort = this.buildSort(sortField, sortOrder, searchAgg);
    const size = searchAgg ? 0 : limit;

    return {
      size,
      track_total_hits: true,
      from,
      query: { bool: { must: mainMust } },
      aggs: aggs,
      sort: sort
    };
  }

  private pushNode(
    group: MARCGroup,
    query: MARCQuery,
    node: any,
    mainMust: any[],
    groupConditions: any[],
    queryMustShould: any[]
  ): void {
    if (!node) return;

    if (group?.operator === 'AND' || group?.operator === 'OR') {
      groupConditions.push(node);
      return;
    }

    if (query?.operator !== undefined) {
      queryMustShould.push(node);
    } else {
      mainMust.push(node);
    }
  }

  private nodeForField(fieldCode: string, innerMust: any[]): any {
    if (!innerMust?.length) return null;

    const fieldType = determineFieldType(fieldCode);
    if (fieldType === 'df') {
      return {
        nested: {
          path: `df_${fieldCode}`,
          query: { bool: { must: innerMust } }
        }
      };
    }

    // CF (a LDR) nejsou nested → vrať prostý bool must
    return { bool: { must: innerMust } };
  }

  private findActiveQuantifierField(query: MARCQuery): { group: MARCGroup; field: MARCField } | null {
    if (!query?.groups?.length) return null;

    let found: { group: MARCGroup; field: MARCField } | null = null;

    for (const g of query.groups) {
      if (!g?.fields?.length) continue;

      for (const f of g.fields) {
        const qType = (f as any).quantifierType as string | undefined;
        const qValue = (f as any).quantifierValue as number | undefined;


        if (!qType || qValue == null) continue;
        if (qType === 'exists' || qType === 'at-least-one') continue;

        if (qType !== 'greater-than' && qType !== 'less-than' && qType !== 'exactly') continue;

        if (found) {
          return null;
        }

        found = { group: g, field: f };
      }
    }

    return found;
  }


  private buildCountQuantifierQueryIfSimple(
    query: MARCQuery,
    sortField: string | undefined,
    sortOrder: 'asc' | 'desc' | undefined,
    searchAgg: boolean,
    limit: number,
    from: number,
    aggFields: MARCField[] = []
  ): any | null {

    // 2) musí být aspoň jedna skupina a jedno pole
    if (!query?.groups?.length) return null;
    const group = query.groups[0];
    if (!group?.fields?.length) return null;

    const field = group.fields[0];
    const qType = field.quantifierType;
    const qValue = field.quantifierValue;

    if (!qType || qValue == null) return null;
    if (qType === 'exists' || qType === 'at-least-one') return null;

    const fieldType = determineFieldType(field.fieldCode);
    if (fieldType !== 'df') return null;

    const nestedPath = `df_${field.fieldCode}`;

    // složíme podmínky stejně jako u normálního dotazu
    const perRuleConds: any[] = [];
    field.rules.forEach(rule => {
      const cond = this.createDfCondition(rule, field.fieldCode);
      if (cond) perRuleConds.push(cond);
    });

    const fsQuery = perRuleConds.length
      ? { bool: { must: perRuleConds } }
      : { match_all: {} };

    const nestedQuery = {
      nested: {
        path: nestedPath,
        score_mode: 'sum',
        query: {
          function_score: {
            query: fsQuery,
            boost_mode: 'replace',
            score_mode: 'max',
            functions: [{ weight: 1 }]
          }
        }
      }
    };

    let scriptSource: string;
    const params: any = {};

    if (qType === 'greater-than') {
      scriptSource = 'return (_score > params.min) ? 1 : 0;';
      params.min = qValue;
    } else if (qType === 'less-than') {
      scriptSource = 'return (_score < params.max) ? 1 : 0;';
      params.max = qValue;
    } else if (qType === 'exactly') {
      scriptSource = 'return (_score == params.exact) ? 1 : 0;';
      params.exact = qValue;
    } else {
      return null;
    }

    // knihovna + báze
    const filters: any[] = [
      { term: { 'library.keyword': query.library.toLowerCase() } }
    ];

    const normalizedBase = MARCQuery.normalizeBase(query.base);
    if (normalizedBase && normalizedBase !== 'ALL') {
      filters.push({ term: { 'base.keyword': query.base } });
    }

    if (!searchAgg && aggFields && aggFields.length) {
      aggFields.forEach(f => {
        const perRule: any[] = [];

        const ft = determineFieldType(f.fieldCode);
        const builder =
          ft === 'df'
            ? this.createDfCondition.bind(this)
            : this.createCfCondition.bind(this);

        f.rules.forEach(r => {
          const cond = builder(r, f.fieldCode);
          if (cond) perRule.push(cond);
        });

        const node = this.nodeForField(f.fieldCode, perRule);
        if (node) {
          filters.push(node); // jako AND filtr
        }
      });
    }
    const aggs = this.buildAggs(query, limit, searchAgg);
    const sort = this.buildSort(sortField, sortOrder, searchAgg);
    const size = searchAgg ? 0 : limit;

    return {
      size,
      from,
      track_total_hits: true,
      min_score: 1,
      query: {
        bool: {
          filter: filters,
          must: [
            {
              script_score: {
                query: nestedQuery,
                script: {
                  source: scriptSource,
                  params
                }
              }
            }
          ]
        }
      },
      ...(aggs ? { aggs } : {}),
      ...(sort ? { sort } : {})
    };
  }



  private createCfCondition(rule: MarcRule, fieldCode: string): any {
    const isLeader = fieldCode.toUpperCase() === 'LDR' || fieldCode.toUpperCase() === 'LEADER';
    const elasticField = isLeader ? 'leader.keyword' : `cf_${fieldCode}.keyword`;
    const rawInput = (rule.input ?? '').trim();

    const withComparison = (q: any) => {
      if (rule.comparison === 'equals') return q;
      return { bool: { must_not: [q] } };
    };

    // 1) prázdný input => existence / neexistence pole
    if (!rawInput) {
      const existsCond = { exists: { field: elasticField } };
      return withComparison(existsCond);
    }

    // 2) regex mód – respektuj indexy (subfieldCode = "from" nebo "from-to")
    if ((rule as any).regex === true) {
      const fromTo = (rule.subfieldCode || '').split('-').map(s => parseInt(s, 10));
      const hasFrom = Number.isFinite(fromTo[0]);
      const fromIndex = hasFrom ? fromTo[0] : NaN;
      const hasTo = Number.isFinite(fromTo[1]);
      const toIndex = hasTo ? fromTo[1] : NaN;

      let pattern: string;

      if (hasFrom && !hasTo) {
        pattern = `.{${fromIndex}}(${rawInput})`;
      } else if (hasFrom && hasTo && toIndex >= fromIndex) {
        pattern = `.{${fromIndex}}(${rawInput}).*`;
      } else {
        pattern = rawInput;
      }

      const reQ = { regexp: { [elasticField]: { value: pattern, flags: 'NONE', case_insensitive: false } } };
      return withComparison(reQ);
    }


    // 3) přesná shoda v uvozovkách
    const m = rawInput.match(/^"(.*)"$/);
    if (m) {
      const exact = m[1];
      const termQ = { term: { [elasticField]: exact } };
      return withComparison(termQ);
    }

    // 4) běžné chování
    // bez indexů => wildcard contains 
    const fromTo = (rule.subfieldCode || '').split('-').map(s => parseInt(s, 10));
    const fromIndex = Number.isFinite(fromTo[0]) ? fromTo[0] : NaN;

    if (isNaN(fromIndex)) {
      const value = rawInput.includes('*') ? rawInput.replace(/\*/g, '.*') : `*${rawInput}*`;
      const wcQ = { wildcard: { [elasticField]: { value, case_insensitive: !rule.matchCase } } };
      return withComparison(wcQ);
    }

    // s indexem => použij regexp
    const userPattern = rawInput.replace(/\*/g, '.*');
    const pattern = `.{${fromIndex}}${userPattern}.*`;
    const reQ = { regexp: { [elasticField]: { value: pattern, flags: 'NONE', case_insensitive: !rule.matchCase } } };
    return withComparison(reQ);
  }

  private buildAggs(query: MARCQuery, limit: number, searchAgg: boolean): any | undefined {
    if (!searchAgg) return undefined;

    const selectedAggs = [query.aggregation1, query.aggregation2, query.aggregation3]
      .filter(agg => agg && agg.userSelected && agg.fieldCode && agg.subfieldCode);

    const aggregations: any = {};
    if (!selectedAggs.length) return undefined;

    let lastAgg = aggregations;
    let lastNestedPath = '';

    selectedAggs.forEach((aggregation, index) => {
      const fieldType = determineFieldType(aggregation.fieldCode);
      const nestedPath = `${fieldType}_${aggregation.fieldCode}`;
      const fullCode = `${nestedPath}.${aggregation.subfieldCode}`;
      const baseAgg = { terms: { field: `${fullCode}.keyword`, size: limit } };

      if (index === 0) {
        lastAgg[nestedPath + '_nested'] = {
          nested: { path: nestedPath },
          aggs: { [fullCode]: baseAgg }
        };
        lastAgg = lastAgg[nestedPath + '_nested'].aggs[fullCode];
        lastNestedPath = nestedPath;
      } else {
        lastAgg.aggs = lastAgg.aggs || {};
        if (nestedPath !== lastNestedPath) {
          lastAgg.aggs['to_root'] = {
            reverse_nested: {},
            aggs: {
              [nestedPath + '_nested']: {
                nested: { path: nestedPath },
                aggs: { [fullCode]: baseAgg }
              }
            }
          };
          lastAgg = lastAgg.aggs['to_root'].aggs[nestedPath + '_nested'].aggs[fullCode];
          lastNestedPath = nestedPath;
        } else {
          lastAgg.aggs[fullCode] = baseAgg;
          lastAgg = lastAgg.aggs[fullCode];
        }
      }

      const isLast = index === selectedAggs.length - 1;
      if (isLast) lastAgg.aggs = { to_root: { reverse_nested: {} } };
    });

    return Object.keys(aggregations).length ? aggregations : undefined;
  }

  private buildSort(sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, searchAgg: boolean): any[] | undefined {
    if (!sortField || !sortOrder || searchAgg) return undefined;

    const extractedField = extractFieldCode(sortField);
    const field = extractedField.toLowerCase() === 'leader' ? 'leader' : extractedField.toUpperCase();
    const subfield = extractSubfieldCode(sortField);
    const fieldType = determineFieldType(field);

    const elasticField =
      (field === 'leader' ? '' : fieldType + '_') +
      field +
      (subfield ? ('.' + subfield) : '') +
      '.keyword';

    return [{
      [elasticField]: {
        order: sortOrder,
        ...(fieldType === 'df'
          ? { nested: { path: `${fieldType}_${field}`, filter: { exists: { field: `${fieldType}_${field}.${subfield}` } } } }
          : {})
      }
    }];
  }


  private createDfCondition(rule: MarcRule, fieldCode: string): any {
    const fieldPath = `df_${fieldCode}.${rule.subfieldCode}.keyword`;
    let raw = (rule.input ?? '').trim();

    // indikátory mají v ES "_" prefix
    if (rule.subfieldCode === 'ind_1' || rule.subfieldCode === 'ind_2') {
      raw = raw ? ('_' + raw) : raw;
    }

    // 1) prázdný vstup = existence / neexistence
    if (raw === '') {
      const existsQ = { exists: { field: fieldPath } };
      if (rule.comparison === 'equals') return existsQ;
      return { bool: { must_not: [existsQ] } };
    }

    // 2) regex 
    if ((rule as any).regex === true) {
      const reQ = { regexp: { [fieldPath]: { value: raw, flags: 'NONE', case_insensitive: false } } };
      if (rule.comparison === 'equals') return reQ;
      return { bool: { must_not: [reQ] } };
    }

    // 3) přesná shoda v uvozovkách ""
    const m = raw.match(/^"(.*)"$/);
    if (m) {
      const exact = m[1];
      const termQ = { term: { [fieldPath]: exact } };
      if (rule.comparison === 'equals') return termQ;
      return { bool: { must_not: [termQ] } };
    }

    let q: any;
    if (raw.includes('*')) {
      q = { wildcard: { [fieldPath]: { value: raw, case_insensitive: !rule.matchCase } } };
    } else {
      q = { wildcard: { [fieldPath]: { value: `*${raw}*`, case_insensitive: !rule.matchCase } } };
    }

    if (rule.comparison === 'equals') return q;
    return { bool: { must_not: [q] } };
  }



  getLibrariesWithBasesViaAggregation(): Observable<{ [library: string]: string[] }> {
    const headers = this.coreApi.authHeader;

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

    return this.http.post<any>(`${this.coreApi.baseUrl}/search`, body, { headers }).pipe(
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
    const headers = this.coreApi.authHeader;

    const extractedField = extractFieldCode(fullCode);
    const field = extractedField.toLowerCase() === 'leader' ? 'leader' : extractedField.toUpperCase();
    const subfield = extractSubfieldCode(fullCode);
    const fieldType = determineFieldType(field);

    const keywordField = `${field === 'leader' ? '' : fieldType + '_'}${field}.keyword`;

    // 1) FILTER kontext
    const filters: any[] = [{ term: { 'library.keyword': library } }];

    // NORMALIZACE BASE: 'ALL' => žádný filtr na base
    const normalizedBase = MARCQuery.normalizeBase(base);
    if (normalizedBase && normalizedBase !== 'ALL') {
      filters.push({ term: { 'base.keyword': base } });
    }

    const query: any = { bool: { filter: filters } };

    const searchRegex = (searchTerm || '').replace(/\*/g, '.*');


    if (fieldType === 'cf') {
      const { from, to } = parseRange(subfield);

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
            shard_size: 200,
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
        `${this.coreApi.baseUrl}/search`,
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

    const nestedPath = `df_${field}`;
    const kw = `df_${fullCode}.keyword`;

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
      `${this.coreApi.baseUrl}/search`,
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


  searchAllAuthorsStartWithQuery(prefix: string, size = 1000) {
    if (!prefix) {
      throw new Error('prefix is required');
    }

    const value = `${prefix}*`;

    const headers = this.coreApi.authHeader;

    const body = {
      size,
      query: {
        bool: {
          filter: [
            {
              nested: {
                path: 'df_700',
                query: { exists: { field: 'df_700.a.keyword' } }
              }
            }
          ],
          must_not: [
            {
              nested: {
                path: 'df_700',
                query: {
                  bool: {
                    must: [
                      { exists: { field: 'df_700.a.keyword' } }
                    ],
                    must_not: [
                      {
                        wildcard: {
                          'df_700.a.keyword': {
                            value,
                            case_insensitive: true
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
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }




  searchAuthorsExactlyTwoStartWithPrefix(prefix: string = 'A', size = 50) {
    if (!prefix) throw new Error('prefix is required');

    const headers = this.coreApi.authHeader;
    const upper = prefix.toUpperCase();

    const body = {
      size,
      track_total_hits: true,
      // malý práh, aby se zahodily dokumenty, kterým script_score vrátí 0
      min_score: 1,
      query: {
        script_score: {
          query: {
            nested: {
              path: "df_700",
              score_mode: "sum", // SUM = počet shod
              query: {
                function_score: {
                  query: {
                    // prefix nad keywordu; pokud potřebuješ case-insensitive, viz poznámky níž
                    bool: {
                      must: [{
                        wildcard: {
                          "df_700.a.keyword": {
                            value: `${prefix}*`,
                            case_insensitive: true
                          }
                        }
                      },
                      {
                        wildcard: {
                          "df_700.4.keyword": {
                            value: `ill`,
                            case_insensitive: true
                          }
                        }
                      }
                      ]
                    }

                  },
                  // každá shoda = 1 bod
                  boost_mode: "replace",
                  score_mode: "max",
                  functions: [{ "weight": 1 }]
                }
              }
            }
          },
          // propusť pouze dokumenty, kde počet shod == 2
          script: { source: "return (_score == 2) ? 1 : 0;" }
        }
      }
    };

    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }

  //   (více než 1 df_700 splňují: a = 'A*' a 4 = 'ill')
  // AND
  // (df_245.a začíná na 'A*')
  searchExactlyQuery(prefix: string = 'A', size = 50) {
    if (!prefix) throw new Error('prefix is required');

    const headers = this.coreApi.authHeader;

    // můžeš mít klidně jinou proměnnou pro název, kdybys chtěla
    const titlePrefix = prefix;

    const body = {
      "size": 1000,
      "track_total_hits": true,
      "min_score": 1,
      "query": {
        "script_score": {
          "query": {
            "bool": {
              "must": [
                {
                  "nested": {
                    "path": "df_700",
                    "score_mode": "sum",
                    "query": {
                      "function_score": {
                        "query": {
                          "bool": {
                            "must": [
                              {
                                "wildcard": {
                                  "df_700.a.keyword": {
                                    "value": "A*",
                                    "case_insensitive": true
                                  }
                                }
                              },
                              {
                                "wildcard": {
                                  "df_700.4.keyword": {
                                    "value": "ill",
                                    "case_insensitive": true
                                  }
                                }
                              }
                            ]
                          }
                        },
                        "boost_mode": "replace",
                        "score_mode": "max",
                        "functions": [
                          { "weight": 1 }
                        ]
                      }
                    }
                  }
                }
              ],
              "filter": [
                {
                  "nested": {
                    "path": "df_245",
                    "query": {
                      "wildcard": {
                        "df_245.a.keyword": {
                          "value": "A*",
                          "case_insensitive": true
                        }
                      }
                    }
                  }
                }
              ]
            }
          },
          "script": {
            "source": "return (_score >= 2) ? 1 : 0;"
          }
        }
      }
    };

    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }

  searchQuantifiedComplexExample(prefix: string = 'A', size: number = 50) {
    if (!prefix) {
      throw new Error('prefix is required');
    }

    const headers = this.coreApi.authHeader;
    const valuePrefix = `${prefix}*`;

    const body = {
      size,
      track_total_hits: true,
      min_score: 1, // kvantifikátor: propustí jen dokumenty, kde script_score vrátí > 0
      query: {
        script_score: {
          // 1) Tady je CELÝ logický dotaz: ( (A AND B) OR (C AND D) ) AND library
          //    + nested + function_score pro kvantifikátor
          query: {
            bool: {
              // věci, které NEMÁME počítat do score → filter
              filter: [
                // knihovna
                { term: { 'library.keyword': 'mzk' } },

                // (A AND B) OR (C AND D)
                {
                  bool: {
                    should: [
                      // A AND B
                      {
                        bool: {
                          must: [
                            // A: df_245.a obsahuje "*hudba*"
                            {
                              nested: {
                                path: 'df_245',
                                query: {
                                  wildcard: {
                                    'df_245.a.keyword': {
                                      value: '*bot*',
                                      case_insensitive: true
                                    }
                                  }
                                }
                              }
                            },
                            // B: df_245.c obsahuje "*2000*"
                            {
                              nested: {
                                path: 'df_245',
                                query: {
                                  wildcard: {
                                    'df_245.c.keyword': {
                                      value: '*jan*',
                                      case_insensitive: true
                                    }
                                  }
                                }
                              }
                            }
                          ]
                        }
                      },

                      // C AND D
                      {
                        bool: {
                          must: [
                            // C: df_100.a začíná na "Novák*"
                            {
                              nested: {
                                path: 'df_100',
                                query: {
                                  wildcard: {
                                    'df_100.a.keyword': {
                                      value: '*nov*',
                                      case_insensitive: true
                                    }
                                  }
                                }
                              }
                            },
                            // D: df_100.4 = "aut"
                            {
                              nested: {
                                path: 'df_100',
                                query: {
                                  wildcard: {
                                    'df_100.4.keyword': {
                                      value: 'aut',
                                      case_insensitive: true
                                    }
                                  }
                                }
                              }
                            }
                          ]
                        }
                      }
                    ],
                    minimum_should_match: 1 // => (A AND B) OR (C AND D)
                  }
                }
              ],

              // must = část, která počítá SCORE pro kvantifikátor
              must: [
                {
                  // nested + function_score nad df_700 pro kvantifikátor
                  nested: {
                    path: 'df_700',
                    score_mode: 'sum', // suma = počet shod
                    query: {
                      function_score: {
                        query: {
                          wildcard: {
                            'df_700.a.keyword': {
                              value: valuePrefix,      // např. "A*"
                              case_insensitive: true
                            }
                          }
                        },
                        boost_mode: 'replace',
                        score_mode: 'sum',
                        functions: [
                          { weight: 1 } // každá shoda = +1
                        ]
                      }
                    }
                  }
                }
              ]
            }
          },

          // 2) KVANTIFIKÁTOR: víc než 3 df_700.a začínají na prefix
          script: {
            source: 'return (_score > params.min) ? 1 : 0;',
            params: {
              min: 1 // „více než 3“
            }
          }
        }
      }
    };

    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }


  searchTwoScriptScore(prefix: string = 'A', size = 50) {
    if (!prefix) throw new Error('prefix is required');

    const headers = this.coreApi.authHeader;
    const valuePrefix = `${prefix}*`;

    const body =
    {
      "size": 50,
      "track_total_hits": true,
      "min_score": 1,
      "query": {
        "script_score": {
          "query": {
            "bool": {
              "filter": [
                { "term": { "library.keyword": "mzk" } }
              ],
              "must": [
                {
                  // kvantifikátor 1 – df_700, váha 1 (jednotky)
                  "nested": {
                    "path": "df_700",
                    "score_mode": "sum",
                    "query": {
                      "function_score": {
                        "query": {
                          "bool": {
                            "must": [
                              {
                                "wildcard": {
                                  "df_700.a.keyword": {
                                    "value": "A*",
                                    "case_insensitive": true
                                  }
                                }
                              },
                              {
                                "wildcard": {
                                  "df_700.4.keyword": {
                                    "value": "ill",
                                    "case_insensitive": true
                                  }
                                }
                              }
                            ]
                          }
                        },
                        "boost_mode": "replace",
                        "score_mode": "sum",
                        "functions": [
                          { "weight": 1 }   // 1 shoda = +1
                        ]
                      }
                    }
                  }
                },
                {
                  // kvantifikátor 2 – df_245, váha 10 (desítky)
                  "nested": {
                    "path": "df_CAT",
                    "score_mode": "sum",
                    "query": {
                      "function_score": {
                        "query": {
                          "wildcard": {
                            "df_CAT.a.keyword": {
                              "value": "B*",
                              "case_insensitive": true
                            }
                          }
                        },
                        "boost_mode": "replace",
                        "score_mode": "sum",
                        "functions": [
                          { "weight": 10 }  // 1 shoda = +10
                        ]
                      }
                    }
                  }
                }
              ]
            }
          },
          "script": {
            "source": `
              // výsledné skóre: score = count700*1 + count245*10
              int total = (int)_score;
              int n700 = total % 10;       // jednotky
              int nCAT = (total / 10) % 10;// desítky (kdybys měl 3. kvantifikátor, dal bys stovky)
    
              // tady si nastavíš logiku kvantifikátorů:
              if (n700 > params.min700 && nCAT >= params.minCAT) {
                return 1;
              } else {
                return 0;
              }
            `,
            "params": {
              "min700": 1,   // „více než 1 df_700“
              "minCAT": 2    // „aspoň 0 df_CAT“, nebo si dáš třeba 1
            }
          }
        }
      }
    };



    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );

  }

  searchTwoScriptScoreOR(prefix: string = 'A', size = 50) {
    if (!prefix) throw new Error('prefix is required');

    const headers = this.coreApi.authHeader;
    const valuePrefix = `${prefix}*`;

    const body =
    {
      size,
      track_total_hits: true,
      min_score: 1,
      query: {
        script_score: {
          query: {
            bool: {
              filter: [
                { term: { 'library.keyword': 'mzk' } }
              ],
              // 🔽 OR mezi kvantifikátory -> SHOULD + minimum_should_match: 1
              should: [
                {
                  // kvantifikátor 1 – df_700, váha 1 (jednotky)
                  nested: {
                    path: 'df_700',
                    score_mode: 'sum',
                    query: {
                      function_score: {
                        query: {
                          bool: {
                            must: [
                              {
                                wildcard: {
                                  'df_700.a.keyword': {
                                    value: valuePrefix,
                                    case_insensitive: true
                                  }
                                }
                              },
                              {
                                wildcard: {
                                  'df_700.4.keyword': {
                                    value: 'ill',
                                    case_insensitive: true
                                  }
                                }
                              }
                            ]
                          }
                        },
                        boost_mode: 'replace',
                        score_mode: 'sum',
                        functions: [
                          { weight: 1 }   // 1 shoda = +1 (jednotky)
                        ]
                      }
                    }
                  }
                },
                {
                  // kvantifikátor 2 – df_CAT, váha 10 (desítky)
                  nested: {
                    path: 'df_CAT',
                    score_mode: 'sum',
                    query: {
                      function_score: {
                        query: {
                          wildcard: {
                            'df_CAT.a.keyword': {
                              value: 'BO*',       // klidně valuePrefix nebo něco jiného
                              case_insensitive: true
                            }
                          }
                        },
                        boost_mode: 'replace',
                        score_mode: 'sum',
                        functions: [
                          { weight: 10 }  // 1 shoda = +10 (desítky)
                        ]
                      }
                    }
                  }
                },
                {
                  // kvantifikátor 1 – df_700, váha 1 (jednotky)
                  nested: {
                    path: 'df_245',

                    query: {
                      bool: {
                        must: [
                          {
                            wildcard: {
                              'df_245.a.keyword': {
                                value: 'B*',
                                case_insensitive: true
                              }
                            }
                          }
                        ]
                      }
                    }

                  }
                },
              ],
              minimum_should_match: 1   // => stačí splnit jeden kvantifikátor
            }
          },
          script: {
            source: `
              // výsledné skóre: score = count700*1 + countCAT*10
              int total = (int)_score;
              int n700 = total % 10;        // jednotky
              int nCAT = (total / 10) % 10; // desítky
  
              // OR logika: stačí, když projde aspoň jeden kvantifikátor
              if (n700 > params.min700 || nCAT >= params.minCAT) {
                return 1;
              } else {
                return 0;
              }
            `,
            params: {
              min700: 1, // „více než 1 df_700…“
              minCAT: 2  // třeba „alespoň 2 df_CAT…“, uprav si podle potřeby
            }
          }
        }
      }
    };

    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }


  // (více než 1 df_700 splňují: a = 'A*' a 4 = 'ill')
  // OR
  // (df_245.a začíná na 'A*')

  searchExactlyQueryOR(prefix: string = 'A', size = 50) {
    if (!prefix) throw new Error('prefix is required');

    const headers = this.coreApi.authHeader;
    const valuePrefix = `${prefix}*`;

    const body = {
      size,
      track_total_hits: true,
      min_score: 1, // zahodí dokumenty, které nakonec mají score 0
      query: {
        bool: {
          should: [
            // větev 1: kvantifikátor nad df_700 přes script_score
            {
              script_score: {
                query: {
                  nested: {
                    path: "df_700",
                    score_mode: "sum",           // sum = sečti skóre všech shod
                    query: {
                      function_score: {
                        query: {
                          bool: {
                            must: [
                              {
                                wildcard: {
                                  "df_700.a.keyword": {
                                    value: valuePrefix,
                                    case_insensitive: true
                                  }
                                }
                              },
                              {
                                wildcard: {
                                  "df_700.4.keyword": {
                                    value: "ill",
                                    case_insensitive: true
                                  }
                                }
                              }
                            ]
                          }
                        },
                        boost_mode: "replace",
                        score_mode: "max",        // každá shodná nested řádka dá 1
                        functions: [
                          { weight: 1 }
                        ]
                      }
                    }
                  }
                },
                // tady z kvantifikátoru uděláme binární "prošlo / neprošlo"
                script: {
                  source: "return (_score >= params.min) ? 1 : 0;",
                  params: {
                    min: 2   // >= 2 shody v df_700
                  }
                }
              }
            },

            // větev 2: df_245.a začíná na prefix
            {
              nested: {
                path: "df_245",
                query: {
                  wildcard: {
                    "df_245.a.keyword": {
                      value: 'Q',
                      case_insensitive: true
                    }
                  }
                }
              }
            }
          ],
          minimum_should_match: 1   // => OR (stačí splnit jednu z větví)
        }
      }
    };

    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }



  // (
  //   (více než 1 df_700 splňují: a = 'A*' a 4 = 'ill')
  //   OR
  //   (df_245.a začíná na '*a*')
  // )
  // AND
  // (df_856.u existuje)

  searchExactlyQueryGroups(prefix: string = 'A', size = 50) {
    if (!prefix) throw new Error('prefix is required');

    const headers = this.coreApi.authHeader;


    const body = {
      "size": 50,
      "track_total_hits": true,
      "query": {
        "bool": {
          "must": [
            {
              "nested": {
                "path": "df_856",
                "query": {
                  "exists": {
                    "field": "df_856.u.keyword"
                  }
                }
              }
            },
            {
              "bool": {
                "should": [
                  {
                    "script": {
                      "script": {
                        "lang": "painless",
                        "source": `
                          def src = params['_source'];
                          if (src == null) return false;
    
                          def arr = src[params.fieldPath];
                          if (arr == null) return false;
    
                          int n = 0;
    
                          if (arr != null) {
                            for (def obj : arr) {
                              boolean ok = true;
    
                              for (def r : params.rules) {
                                String sub = r.subfieldCode;
                                def v = obj[sub];
                                String cmp = r.comparison;
                                String inp = r.input != null ? r.input : '';
                                boolean hasVal = (v != null && v.toString().length() > 0);
                                boolean isQuoted = (r.isQuoted != null && r.isQuoted);
    
                                if (inp.length() == 0) {
                                  if (cmp == 'equals') {
                                    if (!hasVal) { ok = false; break; }
                                  } else {
                                    if (hasVal) { ok = false; break; }
                                  }
                                } else {
                                  if (!hasVal) { ok = false; break; }
                                  String s = v.toString();
    
                                  if (isQuoted) {
                                    String exact = inp;
                                    boolean matched = s.equals(exact);
                                    if (cmp == 'equals' && !matched) { ok = false; break; }
                                    if (cmp == 'not-equals' && matched) { ok = false; break; }
                                  } else {
                                    String p = inp.toLowerCase();
                                    String v2 = s.toLowerCase();
                                    boolean matched = false;
    
                                    int firstStar = p.indexOf('*');
                                    int lastStar = p.lastIndexOf('*');
    
                                    if (firstStar == -1) {
                                      matched = v2.equals(p);
                                    } else if (firstStar == 0 && lastStar == p.length() - 1 && p.length() > 2) {
                                      String mid = p.substring(1, p.length() - 1);
                                      matched = v2.contains(mid);
                                    } else if (firstStar == 0) {
                                      String suf = p.substring(1);
                                      matched = v2.endsWith(suf);
                                    } else if (lastStar == p.length() - 1) {
                                      String pref = p.substring(0, p.length() - 1);
                                      matched = v2.startsWith(pref);
                                    } else {
                                      String pref = p.substring(0, firstStar);
                                      String suf = p.substring(lastStar + 1);
                                      matched = v2.startsWith(pref) && v2.endsWith(suf);
                                    }
    
                                    if (cmp == 'equals' && !matched) { ok = false; break; }
                                    if (cmp == 'not-equals' && matched) { ok = false; break; }
                                  }
                                }
                              }
    
                              if (ok) { n++; }
                            }
                          }
    
                          if (params.type == 'greater-than') {
                            return n > params.value;
                          } else if (params.type == 'less-than') {
                            return n < params.value;
                          } else if (params.type == 'exactly') {
                            return n == params.value;
                          }
                          return true;
                        `,
                        "params": {
                          "fieldPath": "df_700",
                          "type": "greater-than",
                          "value": 1,
                          "rules": [
                            { "subfieldCode": "a", "comparison": "equals", "input": "A*", "isQuoted": false },
                            { "subfieldCode": "4", "comparison": "equals", "input": "ill", "isQuoted": false }
                          ]
                        }
                      }
                    }
                  },
                  {
                    "nested": {
                      "path": "df_245",
                      "query": {
                        "wildcard": {
                          "df_245.a.keyword": {
                            "value": "*a*",
                            "case_insensitive": true
                          }
                        }
                      }
                    }
                  }
                ],
                "minimum_should_match": 1
              }
            }
          ]
        }
      }
    }
      ;

    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }

  searchSourceDebug() {
    const headers = this.coreApi.authHeader;

    const body = {
      "size": 1,
      "query": {
        "term": { "_id": "F3sIK5kBWYF1gd1VN116" }
      },
      "script_fields": {
        "debug_src": {
          "script": {
            "lang": "painless",
            "source": "return params['df_700'];"
          }
        }
      }
    };

    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }


  // (
  //   (více než 0 df_700 splňují: a = 'A*' a 4 = 'ill')
  //   AND
  //   (df_245.a obsahuje '*a*')
  // )
  // AND
  // (df_856.u existuje)
  searchExactlyQueryGroupsA(prefix: string = 'A', size = 50) {
    if (!prefix) throw new Error('prefix is required');

    const headers = this.coreApi.authHeader;


    const body = {
      "size": 50,
      "track_total_hits": true,
      "query": {
        "bool": {
          "must": [
            {
              "nested": {
                "path": "df_856",
                "query": {
                  "exists": {
                    "field": "df_856.u.keyword"
                  }
                }
              }
            },
            {
              "bool": {
                "must": [
                  {
                    "script": {
                      "script": {
                        "lang": "painless",
                        "source": `
                        def src = _source; 
                        def arr = src[params.fieldPath];

                          if (arr == null) return false;
    
                          int n = 0;
    
                          if (arr != null) {
                            for (def obj : arr) {
                              boolean ok = true;
    
                              for (def r : params.rules) {
                                String sub = r.subfieldCode;
                                def v = obj[sub];
                                String cmp = r.comparison;
                                String inp = r.input != null ? r.input : '';
                                boolean hasVal = (v != null && v.toString().length() > 0);
                                boolean isQuoted = (r.isQuoted != null && r.isQuoted);
    
                                if (inp.length() == 0) {
                                  if (cmp == 'equals') {
                                    if (!hasVal) { ok = false; break; }
                                  } else {
                                    if (hasVal) { ok = false; break; }
                                  }
                                } else {
                                  if (!hasVal) { ok = false; break; }
                                  String s = v.toString();
    
                                  if (isQuoted) {
                                    String exact = inp;
                                    boolean matched = s.equals(exact);
                                    if (cmp == 'equals' && !matched) { ok = false; break; }
                                    if (cmp == 'not-equals' && matched) { ok = false; break; }
                                  } else {
                                    String p = inp.toLowerCase();
                                    String v2 = s.toLowerCase();
                                    boolean matched = false;
    
                                    int firstStar = p.indexOf('*');
                                    int lastStar = p.lastIndexOf('*');
    
                                    if (firstStar == -1) {
                                      matched = v2.equals(p);
                                    } else if (firstStar == 0 && lastStar == p.length() - 1 && p.length() > 2) {
                                      String mid = p.substring(1, p.length() - 1);
                                      matched = v2.contains(mid);
                                    } else if (firstStar == 0) {
                                      String suf = p.substring(1);
                                      matched = v2.endsWith(suf);
                                    } else if (lastStar == p.length() - 1) {
                                      String pref = p.substring(0, p.length() - 1);
                                      matched = v2.startsWith(pref);
                                    } else {
                                      String pref = p.substring(0, firstStar);
                                      String suf = p.substring(lastStar + 1);
                                      matched = v2.startsWith(pref) && v2.endsWith(suf);
                                    }
    
                                    if (cmp == 'equals' && !matched) { ok = false; break; }
                                    if (cmp == 'not-equals' && matched) { ok = false; break; }
                                  }
                                }
                              }
    
                              if (ok) { n++; }
                            }
                          }
    
                          if (params.type == 'greater-than') {
                            return n > params.value;
                          } else if (params.type == 'less-than') {
                            return n < params.value;
                          } else if (params.type == 'exactly') {
                            return n == params.value;
                          }
                          return true;
                        `,
                        "params": {
                          "fieldPath": "df_700",
                          "type": "greater-than",
                          "value": 0,
                          "rules": [
                            { "subfieldCode": "a", "comparison": "equals", "input": "A*", "isQuoted": false },
                            { "subfieldCode": "4", "comparison": "equals", "input": "ill", "isQuoted": false }
                          ]
                        }
                      }
                    }
                  },
                  {
                    "nested": {
                      "path": "df_245",
                      "query": {
                        "wildcard": {
                          "df_245.a.keyword": {
                            "value": "*a*",
                            "case_insensitive": true
                          }
                        }
                      }
                    }
                  }
                ],
              }
            }
          ]
        }
      }
    }
      ;

    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }

  // (
  //   (více než 2 df_700 splňují: a = 'A*' a 4 = 'ill')
  //   AND
  //   (df_245.a začíná na 'A*')
  // )
  // AND
  // (df_856.u existuje)

  searchExactlyQueryGroupsAND(prefix: string = 'A', size = 50) {
    if (!prefix) throw new Error('prefix is required');

    const headers = this.coreApi.authHeader;

    const body = {
      size,
      track_total_hits: true,
      query: {
        script_score: {
          query: {
            bool: {
              filter: [
                // knihovna
                {
                  term: { 'library.keyword': 'mzk' }
                },
                // df_856.u existuje
                {
                  nested: {
                    path: 'df_856',
                    query: {
                      exists: { field: 'df_856.u.keyword' }
                    }
                  }
                },
                // tenhle bool = (df_245.a začíná na prefix) AND (více než 2 df_700 splňují ...)
                {
                  bool: {
                    must: [
                      // df_245.a začíná na prefix (A*)
                      {
                        nested: {
                          path: 'df_245',
                          query: {
                            wildcard: {
                              'df_245.a.keyword': {
                                value: `${prefix}*`,
                                case_insensitive: true
                              }
                            }
                          }
                        }
                      },
                      // kvantifikátor nad df_700: víc než 2 shody (a prefix*, 4 = ill)
                      {
                        nested: {
                          path: 'df_700',
                          score_mode: 'sum',
                          query: {
                            function_score: {
                              query: {
                                bool: {
                                  must: [
                                    {
                                      wildcard: {
                                        'df_700.a.keyword': {
                                          value: `${prefix}*`,
                                          case_insensitive: true
                                        }
                                      }
                                    },
                                    {
                                      wildcard: {
                                        'df_700.4.keyword': {
                                          value: 'ill',
                                          case_insensitive: true
                                        }
                                      }
                                    }
                                  ]
                                }
                              },
                              boost_mode: 'replace',
                              score_mode: 'sum',
                              functions: [
                                { weight: 1 } // každá shoda = +1 bod
                              ]
                            }
                          }
                        }
                      }
                    ]
                  }
                }
              ]
            }
          },
          // kvantifikátor: víc než 2 shody -> _score > 2
          script: {
            source: 'return _score > params.min ? 1 : 0;',
            params: { min: 2 }
          }
        }
      }
    };

    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }


  searchRecordsWithExactlyTwoSecondaryAuthors(size = 50) {
    const headers = this.coreApi.authHeader;

    const body = {
      size,
      track_total_hits: true,
      // zahodí dokumenty, kterým script vrátí 0
      min_score: 1,
      query: {
        script_score: {
          // 1) uvnitř nested matchneme KAŽDÉHO vedlejšího autora
          query: {
            nested: {
              path: "df_100",
              score_mode: "sum", // suma = počet matchnutých nested objektů
              query: {
                function_score: {
                  query: { match_all: {} },      // počítáme všechny df_700
                  boost_mode: "replace",
                  score_mode: "max",
                  functions: [{ weight: 1 }]     // každý autor = 1 bod
                }
              }
            }
          },
          // 2) propusť jen dokumenty, kde počet autorů == 2
          script: { source: "return (_score > 1) ? 1 : 0;" }
        }
      }
    };

    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }

  searchRecordsWithMoreThanNSecondaryAuthors(minCount = 6, size = 50) {
    const headers = this.coreApi.authHeader;

    const body = {
      size,
      track_total_hits: true,
      min_score: 1, // propustí jen dokumenty, kde script_score vrátí > 0
      query: {
        script_score: {
          query: {
            nested: {
              path: "df_700",
              score_mode: "sum", // suma = počet nested objektů df_700
              query: {
                function_score: {
                  query: { match_all: {} }, // počítáme všechny df_700 záznamy
                  boost_mode: "replace",
                  score_mode: "max",
                  functions: [{ weight: 1 }] // každý autor = 1 bod
                }
              }
            }
          },
          script: {
            // Vrátí 1, pokud je počet vedlejších autorů > minCount, jinak 0
            source: "return (_score > params.min) ? 1 : 0;",
            params: { min: minCount }
          }
        }
      }
    };

    return this.http.post<any>(
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    );
  }

}





