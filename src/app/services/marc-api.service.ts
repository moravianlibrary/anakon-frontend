import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { MARCQuery, MARCGroup, MARCField, MarcRule } from '../models/marc-query.model';
import { determineFieldType, extractFieldCode, extractSubfieldCode, parseRange } from '../utils/marc-utils';
import { CoreApiService } from './core-api.service';

@Injectable({
  providedIn: 'root'
})
export class MarcApiService {


  constructor(private coreApi: CoreApiService, private http: HttpClient) { }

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

    if (!searchAgg && aggFields.length > 0) {
      aggFields.forEach(field => {
        const nestedConditions: any[] = [];
        field.rules.forEach(rule => {
          nestedConditions.push(this.createDfCondition(rule, field.fieldCode));
        });
        const condition = {
          nested: {
            path: determineFieldType(field.fieldCode) + '_' + field.fieldCode,
            query: { bool: { must: nestedConditions } }
          }
        };
        mainMust.push(condition);
      });
    }

    const queryMustShould: any[] = []; // Operator na úrovni query (AND/OR)

    query.groups.forEach((group: MARCGroup) => {
      const groupConditions: any[] = [];

      group.fields.forEach(field => {
        let condition: any;

        if (determineFieldType(field.fieldCode) === 'cf') {
          let elasticField = `cf_${field.fieldCode}.keyword`;
          if (field.fieldCode.toUpperCase() === 'LDR' || field.fieldCode.toUpperCase() === 'LEADER') {
            elasticField = 'leader.keyword';
          }

          const perRuleConds: any[] = [];

          field.rules.forEach(rule => {
            const rawInput = (rule.input ?? '').trim();

            // prázdný = existence / neexistence pole (bez ohledu na indexy)
            if (!rawInput) {
              const existsCond = { exists: { field: elasticField } };
              if (rule.comparison === 'equals') {
                perRuleConds.push(existsCond);
              } else {
                perRuleConds.push({ bool: { must_not: [existsCond] } });
              }
              return;
            }

            // regex mód 
            if ((rule as any).regex === true) {
              const reQ = { regexp: { [elasticField]: { value: rawInput, flags: 'NONE' } } };
              if (rule.expanded) {
                const variants = rawInput.split('\n').map(v => v.trim()).filter(Boolean);
                if (variants.length) {
                  perRuleConds.push({
                    bool: {
                      should: variants.map(v => ({ regexp: { [elasticField]: { value: v, flags: 'NONE' } } })),
                      minimum_should_match: 1
                    }
                  });
                }
              } else {
                perRuleConds.push(reQ);
              }
              return;
            }

            // přesná shoda v uvozovkách "…"
            const m = rawInput.match(/^"(.*)"$/);
            if (m) {
              const exact = m[1];
              const termQ = { term: { [elasticField]: exact } };
              if (rule.expanded) {
                const variants = rawInput.split('\n').map(v => v.trim()).filter(Boolean).map(v => v.replace(/^"|"$/g, ''));
                if (variants.length) {
                  perRuleConds.push({
                    bool: {
                      should: variants.map(v => ({ term: { [elasticField]: v } })),
                      minimum_should_match: 1
                    }
                  });
                }
              } else {
                perRuleConds.push(termQ);
              }
              return;
            }

            // běžné chování (bez regex/uvozovek):
            const fromTo = (rule.subfieldCode || '').split('-').map(s => parseInt(s, 10));
            const fromIndex = Number.isFinite(fromTo[0]) ? fromTo[0] : NaN;

            // CF: pokud NEJSOU zadané indexy (fromIndex je NaN), NENÍ zapnutý regex mód
            // a není to přesná shoda v uvozovkách, použij wildcard s case_insensitive.
            if (isNaN(fromIndex) && !(rule as any).regex && !/^".*"$/.test(rawInput)) {
              const toWildcard = (s: string) => s.includes('*') ? s : `*${s}*`;

              if (rule.expanded) {
                const variants = rawInput.split('\n').map(v => v.trim()).filter(Boolean);
                if (variants.length) {
                  perRuleConds.push({
                    bool: {
                      should: variants.map(v => ({
                        wildcard: {
                          [elasticField]: { value: toWildcard(v), case_insensitive: !rule.matchCase }
                        }
                      })),
                      minimum_should_match: 1
                    }
                  });
                }
              } else {
                perRuleConds.push({
                  wildcard: {
                    [elasticField]: { value: toWildcard(rawInput), case_insensitive: !rule.matchCase }
                  }
                });
              }
              return;
            }


            // převeď hvězdičky na regex
            const userPattern = rawInput.replace(/\*/g, '.*');

            const surroundContains = (p: string) => {
              let s = p;
              if (!s.startsWith('.*')) s = '.*' + s;
              if (!s.endsWith('.*')) s = s + '.*';
              return s;
            };

            const toRegexPattern = (val: string) => {
              if (!isNaN(fromIndex)) {
                // respektuj pozici startu – bez leading .* (už posouváme .{from})
                return `.{${fromIndex}}${val}.*`;
              }
              // obsahuje
              return surroundContains(val);
            };

            if (rule.expanded) {
              const variants = rawInput.split('\n').map(v => v.trim()).filter(Boolean);
              if (!variants.length) return;
              perRuleConds.push({
                bool: {
                  should: variants.map(v => ({
                    regexp: { [elasticField]: { value: toRegexPattern(v.replace(/\*/g, '.*')), flags: 'NONE' } }
                  })),
                  minimum_should_match: 1
                }
              });
            } else {
              const pattern = toRegexPattern(userPattern);
              perRuleConds.push({ regexp: { [elasticField]: { value: pattern, flags: 'NONE' } } });
            }
          });


          condition = perRuleConds.length > 0
            ? { bool: { must: perRuleConds } }
            : undefined as any;

          if (condition) {
            if (group.operator === 'AND' || group.operator === 'OR') {
              groupConditions.push(condition);
            } else if (query.operator !== undefined) {
              queryMustShould.push(condition);
            } else {
              mainMust.push(condition);
            }
          }


        } else {
          const perRuleConds: any[] = [];
          const extraTopLevelConds: any[] = [];

          field.rules.forEach(rule => {
            if (rule.expanded) {
              const variants = (rule.input || '')
                .split('\n')
                .map(v => v.trim())
                .filter(v => v !== '');
              if (variants.length === 0) {
                const nestedPath = `df_${field.fieldCode}`;
                const sub = (rule.subfieldCode || '').trim();

                if (!sub) {
                  // 856=  -> existuje libovolný 856
                  // 856≠ -> neexistuje žádný 856
                  const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };
                  if (rule.comparison === 'equals') {
                    // přímo jako samostatná podmínka skupiny
                    const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };

                    if (rule.comparison === 'equals') {
                      if (group.operator === 'AND' || group.operator === 'OR') {
                        groupConditions.push(existsAny);
                      } else if (query.operator !== undefined) {
                        queryMustShould.push(existsAny);
                      } else {
                        mainMust.push(existsAny);
                      }
                    } else { // not-equals
                      const notExistsAny = { bool: { must_not: [existsAny] } };
                      if (group.operator === 'AND' || group.operator === 'OR') {
                        groupConditions.push(notExistsAny);
                      } else if (query.operator !== undefined) {
                        queryMustShould.push(notExistsAny);
                      } else {
                        mainMust.push(notExistsAny);
                      }
                    }
                    return;

                  } else {
                    // top-level must_not (mimo nested obálku)
                    extraTopLevelConds.push({ bool: { must_not: [existsAny] } });
                  }
                } else {
                  // 100.a=  -> existuje df_100.a
                  // 100.a≠  -> neexistuje pole 100 NEBO (existuje 100 a neexistuje v něm a)
                  const fieldPath = `df_${field.fieldCode}.${sub}.keyword`;
                  if (rule.comparison === 'equals') {
                    perRuleConds.push({ exists: { field: fieldPath } });
                  } else {
                    extraTopLevelConds.push({
                      bool: {
                        must_not: [{
                          nested: { path: nestedPath, query: { exists: { field: fieldPath } } }
                        }]
                      }
                    });
                  }
                }
                return;
              }

              const shouldConds = variants.map(val =>
                this.createDfCondition({ ...rule, input: val }, field.fieldCode)
              );
              perRuleConds.push({ bool: { should: shouldConds, minimum_should_match: 1 } });
            } else {
              const raw = (rule.input ?? '').trim();

              if (!raw) {
                const nestedPath = `df_${field.fieldCode}`;
                const sub = (rule.subfieldCode || '').trim();

                if (!sub) {
                  // 856=  -> existuje libovolný 856
                  // 856≠ -> neexistuje žádný 856
                  const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };
                  if (rule.comparison === 'equals') {
                    // přímo jako samostatná podmínka skupiny

                    const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };

                    if (rule.comparison === 'equals') {
                      if (group.operator === 'AND' || group.operator === 'OR') {
                        groupConditions.push(existsAny);
                      } else if (query.operator !== undefined) {
                        queryMustShould.push(existsAny);
                      } else {
                        mainMust.push(existsAny);
                      }
                    } else { // not-equals
                      const notExistsAny = { bool: { must_not: [existsAny] } };
                      if (group.operator === 'AND' || group.operator === 'OR') {
                        groupConditions.push(notExistsAny);
                      } else if (query.operator !== undefined) {
                        queryMustShould.push(notExistsAny);
                      } else {
                        mainMust.push(notExistsAny);
                      }
                    }
                    return;

                  } else {
                    // top-level must_not (mimo nested obálku)
                    extraTopLevelConds.push({ bool: { must_not: [existsAny] } });
                  }
                } else {
                  // 100.a=  -> existuje df_100.a
                  // 100.a≠  -> neexistuje pole 100 NEBO (existuje 100 a neexistuje v něm a)
                  const fieldPath = `df_${field.fieldCode}.${sub}.keyword`;
                  if (rule.comparison === 'equals') {
                    perRuleConds.push({ exists: { field: fieldPath } });
                  } else {
                    extraTopLevelConds.push({
                      bool: {
                        must_not: [{
                          nested: { path: nestedPath, query: { exists: { field: fieldPath } } }
                        }]
                      }
                    });
                  }
                }
                return;
              }

              // Neprázdný input – původní chování
              perRuleConds.push(this.createDfCondition(rule, field.fieldCode));
            }
          });

          // Vytvoř nested podmínku jen pokud máme něco uvnitř
          if (perRuleConds.length > 0) {
            const nestedCond = {
              nested: {
                path: determineFieldType(field.fieldCode) + '_' + field.fieldCode,
                query: { bool: { must: perRuleConds } }
              }
            };
            if (group.operator === 'AND' || group.operator === 'OR') {
              groupConditions.push(nestedCond);
            } else if (group.operator === undefined) {
              if (query.operator !== undefined) queryMustShould.push(nestedCond);
              else mainMust.push(nestedCond);
            }
          }

          // „Top-level“ not-exists (pro prázdný input + not-equals)
          for (const topCond of extraTopLevelConds) {
            if (group.operator === 'AND' || group.operator === 'OR') {
              groupConditions.push(topCond);
            } else if (group.operator === undefined) {
              if (query.operator !== undefined) queryMustShould.push(topCond);
              else mainMust.push(topCond);
            }
          }
        }
      });

      if (group.operator === 'AND') {
        if (query.operator !== undefined) queryMustShould.push({ bool: { must: groupConditions } });
        else mainMust.push({ bool: { must: groupConditions } });
      } else if (group.operator === 'OR') {
        const orNode = { bool: { should: groupConditions, minimum_should_match: 1 } };
        if (query.operator !== undefined) queryMustShould.push(orNode);
        else mainMust.push(orNode);
      }
    });

    if (query.operator === 'AND') {
      mainMust.push({ bool: { must: queryMustShould } });
    } else if (query.operator === 'OR') {
      mainMust.push({ bool: { should: queryMustShould, minimum_should_match: 1 } });
    }

    const aggregations: any = {};
    if (searchAgg) {
      const selectedAggs = [query.aggregation1, query.aggregation2, query.aggregation3]
        .filter(agg => agg && agg.userSelected && agg.fieldCode && agg.subfieldCode);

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
    }

    const size = searchAgg ? 0 : limit;

    let sort: any = undefined;
    if (sortField && sortOrder && !searchAgg) {
      const extractedField = extractFieldCode(sortField);
      const field = extractedField.toLowerCase() === 'leader' ? 'leader' : extractedField.toUpperCase();
      const subfield = extractSubfieldCode(sortField);
      const fieldType = determineFieldType(field);

      const elasticField = (field === 'leader' ? '' : fieldType + '_') + field + (subfield ? ('.' + subfield) : '') + '.keyword';

      sort = [{
        [elasticField]: {
          order: sortOrder,
          ...(fieldType === 'df'
            ? { nested: { path: `${fieldType}_${field}`, filter: { exists: { field: `${fieldType}_${field}.${subfield}` } } } }
            : {})
        }
      }];
    }

    return {
      size,
      track_total_hits: true,
      from,
      query: { bool: { must: mainMust } },
      aggs: Object.keys(aggregations).length ? aggregations : undefined,
      sort: sort ? sort : undefined
    };
  }


  search(query: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, searchAgg: boolean, size: number, from: number, aggRules: MARCField[] = []): Observable<any> {
    const headers = this.coreApi.authHeader;

    const body = this.buildMARCElasticSearchQuery(query, sortField, sortOrder, searchAgg, size, from, aggRules);
    return this.http.post(this.coreApi.baseUrl + '/search', body, { headers: headers });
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
      const reQ = { regexp: { [fieldPath]: { value: raw, flags: 'NONE' } } };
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


  searchAllAuthorsStartWithQuery(prefix: string, size = 50) {
    if (!prefix) {
      throw new Error('prefix is required');
    }

    const value = `${prefix}*`; // začíná na prefix (bez ^)

    const headers = this.coreApi.authHeader;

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
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    ).subscribe(res => console.log(res));
  }

  searchAuthorsExactlyTwoStartWithJ(prefix: string = 'A', size = 50) {
    if (!prefix) {
      throw new Error('prefix is required');
    }

    const headers = this.coreApi.authHeader;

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
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    ).subscribe(res => console.log(res));
  }

  searchDocsWithExactlyTwoDf100(size = 50) {
    const headers = this.coreApi.authHeader;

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
      `${this.coreApi.baseUrl}/search`,
      body,
      { headers }
    ).subscribe(res => console.log(res));
  }

}





