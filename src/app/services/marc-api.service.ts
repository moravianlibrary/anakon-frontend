// import { Injectable } from '@angular/core';
// import { HttpClient, HttpParams } from '@angular/common/http';
// import { EMPTY, Observable, catchError, expand, map, of, reduce } from 'rxjs';
// import { MARCQuery, MARCGroup, MARCField, MarcRule } from '../models/marc-query.model';
// import { determineFieldType, extractFieldCode, extractSubfieldCode, parseRange } from '../utils/marc-utils';
// import { CoreApiService } from './core-api.service';

// @Injectable({
//   providedIn: 'root'
// })
// export class MarcApiService {

//   constructor(private coreApi: CoreApiService, private http: HttpClient) { }

//   search(query: MARCQuery, sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, searchAgg: boolean, size: number, from: number, aggRules: MARCField[] = []): Observable<any> {
//     const headers = this.coreApi.authHeader;

//     const body = this.buildMARCElasticSearchQuery(query, sortField, sortOrder, searchAgg, size, from, aggRules);
//     return this.http.post(this.coreApi.baseUrl + '/search', body, { headers: headers });
//   }

//   private buildMARCElasticSearchQuery(
//     query: MARCQuery,
//     sortField: string | undefined,
//     sortOrder: 'asc' | 'desc' | undefined,
//     searchAgg: boolean,
//     limit: number,
//     from: number,
//     aggFields: MARCField[] = []
//   ): any {
//     const mainMust: any[] = [{ term: { 'library.keyword': query.library.toLowerCase() } }];

//     const baseCodes = Array.isArray((query as any).bases) ? (query as any).bases : [];
//     const normalizedBases = baseCodes
//       .map((b: any) => MARCQuery.normalizeBase(b))
//       .filter((b: any) => !!b && b !== 'ALL');

//     const uniqBases = Array.from(new Set(normalizedBases));

//     if (uniqBases.length === 1) {
//       mainMust.push({ term: { 'base.keyword': uniqBases[0] } });
//     } else if (uniqBases.length > 1) {
//       mainMust.push({
//         bool: {
//           should: uniqBases.map(b => ({ term: { 'base.keyword': b } })),
//           minimum_should_match: 1
//         }
//       });
//     }
//     const multiQuantQuery = this.buildMultiQuantifierQueryIfPresent(
//       query,
//       sortField,
//       sortOrder,
//       searchAgg,
//       limit,
//       from,
//       aggFields
//     );
//     if (multiQuantQuery) {
//       return multiQuantQuery;
//     }


//     // agregace 
//     if (!searchAgg && aggFields.length > 0) {
//       aggFields.forEach(field => {
//         const perRuleConds: any[] = [];

//         const ft = determineFieldType(field.fieldCode);
//         const builder =
//           ft === 'df'
//             ? this.createDfCondition.bind(this)
//             : this.createCfCondition.bind(this);

//         field.rules.forEach(rule => {
//           perRuleConds.push(builder(rule, field.fieldCode));
//         });

//         const node = this.nodeForField(field.fieldCode, perRuleConds);
//         if (node) mainMust.push(node);
//       });
//     }

//     const queryMustShould: any[] = []; // query.operator 

//     // skupiny/podmínky
//     query.groups.forEach((group: MARCGroup) => {
//       const groupConditions: any[] = [];

//       const pushFieldConds = (fieldCode: string, musts: any[]) => {
//         if (!musts.length) return;
//         const fieldType = determineFieldType(fieldCode);
//         const condNode =
//           fieldType === 'df'
//             ? { nested: { path: `${fieldType}_${fieldCode}`, query: { bool: { must: musts } } } }
//             : { bool: { must: musts } };

//         if (group.operator === 'AND' || group.operator === 'OR') {
//           groupConditions.push(condNode);
//         } else if (group.operator === undefined) {
//           if (query.operator !== undefined) queryMustShould.push(condNode);
//           else mainMust.push(condNode);
//         }
//       };

//       group.fields.forEach(field => {
//         const fieldType = determineFieldType(field.fieldCode);

//         // CF
//         if (fieldType === 'cf') {
//           const perRuleConds: any[] = [];

//           field.rules.forEach(rule => {
//             if (rule.expanded) {
//               const variants = (rule.input || '').split('\n').map(v => v.trim()).filter(Boolean);
//               if (variants.length === 0) {
//                 // expanded bez variant = chovej se jako prázdný vstup (existuje/neexistuje)
//                 perRuleConds.push(this.createCfCondition({ ...rule, input: '' } as MarcRule, field.fieldCode));
//               } else {
//                 // více variant => OR (should); respektuj comparison tím, že NOT aplikujeme nad celým should
//                 const qs = variants.map(v => this.createCfCondition({ ...rule, input: v } as MarcRule, field.fieldCode));
//                 const node = { bool: { should: qs, minimum_should_match: 1 } };
//                 if (rule.comparison === 'equals') {
//                   perRuleConds.push(node);
//                 } else {
//                   perRuleConds.push({ bool: { must_not: [node] } });
//                 }
//               }
//             } else {
//               perRuleConds.push(this.createCfCondition(rule, field.fieldCode));
//             }
//           });

//           if (perRuleConds.length === 1) {
//             this.pushNode(group, query, perRuleConds[0], mainMust, groupConditions, queryMustShould);
//           } else if (perRuleConds.length > 1) {
//             this.pushNode(group, query, { bool: { must: perRuleConds } }, mainMust, groupConditions, queryMustShould);
//           }

//         }
//         else {
//           // DF
//           const perRuleConds: any[] = [];
//           const extraTopLevelConds: any[] = [];

//           field.rules.forEach(rule => {
//             if (rule.expanded) {
//               const variants = (rule.input || '').split('\n').map(v => v.trim()).filter(v => v !== '');
//               if (variants.length === 0) {
//                 const nestedPath = `df_${field.fieldCode}`;
//                 const sub = (rule.subfieldCode || '').trim();

//                 if (!sub) {
//                   const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };
//                   if (rule.comparison === 'equals') {
//                     this.pushNode(group, query, existsAny, mainMust, groupConditions, queryMustShould);
//                   } else {
//                     const notExistsAny = { bool: { must_not: [existsAny] } };
//                     this.pushNode(group, query, notExistsAny, mainMust, groupConditions, queryMustShould);
//                   }
//                 } else {
//                   // top-level must_not (mimo nested obálku)
//                   const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };
//                   extraTopLevelConds.push({ bool: { must_not: [existsAny] } });
//                 }
//                 return;
//               }

//               const shouldConds = variants.map(val => this.createDfCondition({ ...rule, input: val }, field.fieldCode));
//               perRuleConds.push({ bool: { should: shouldConds, minimum_should_match: 1 } });

//             } else {
//               const raw = (rule.input ?? '').trim();

//               if (!raw) {
//                 const nestedPath = `df_${field.fieldCode}`;
//                 const sub = (rule.subfieldCode || '').trim();

//                 if (!sub) {
//                   const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };
//                   if (rule.comparison === 'equals') {
//                     this.pushNode(group, query, existsAny, mainMust, groupConditions, queryMustShould);
//                   } else {
//                     const notExistsAny = { bool: { must_not: [existsAny] } };
//                     this.pushNode(group, query, notExistsAny, mainMust, groupConditions, queryMustShould);
//                   }
//                 } else {
//                   const fieldPath = `df_${field.fieldCode}.${sub}.keyword`;
//                   if (rule.comparison === 'equals') {
//                     perRuleConds.push({ exists: { field: fieldPath } });
//                   } else {
//                     extraTopLevelConds.push({
//                       bool: { must_not: [{ nested: { path: nestedPath, query: { exists: { field: fieldPath } } } }] }
//                     });
//                   }
//                 }
//                 return;
//               }

//               perRuleConds.push(this.createDfCondition(rule, field.fieldCode));
//             }
//           });

//           const node = this.nodeForField(field.fieldCode, perRuleConds);
//           if (node) this.pushNode(group, query, node, mainMust, groupConditions, queryMustShould);

//           // top-level not-exists (pro prázdný input + not-equals)
//           for (const topCond of extraTopLevelConds) {
//             this.pushNode(group, query, topCond, mainMust, groupConditions, queryMustShould);
//           }
//         }
//       });

//       // uzavření skupiny AND/OR
//       if (group.operator === 'AND') {
//         const node = { bool: { must: groupConditions } };
//         if (query.operator !== undefined) queryMustShould.push(node);
//         else mainMust.push(node);
//       } else if (group.operator === 'OR') {
//         const node = { bool: { should: groupConditions, minimum_should_match: 1 } };
//         if (query.operator !== undefined) queryMustShould.push(node);
//         else mainMust.push(node);
//       }

//     });

//     // uzavření query-level AND/OR
//     if (query.operator === 'AND') {
//       mainMust.push({ bool: { must: queryMustShould } });
//     } else if (query.operator === 'OR') {
//       mainMust.push({ bool: { should: queryMustShould, minimum_should_match: 1 } });
//     }

//     const aggs = this.buildAggs(query, limit, searchAgg);
//     const sort = this.buildSort(sortField, sortOrder, searchAgg);
//     const size = searchAgg ? 0 : limit;

//     return {
//       size,
//       track_total_hits: true,
//       from,
//       query: { bool: { must: mainMust } },
//       aggs: aggs,
//       sort: sort
//     };
//   }

//   private pushNode(
//     group: MARCGroup,
//     query: MARCQuery,
//     node: any,
//     mainMust: any[],
//     groupConditions: any[],
//     queryMustShould: any[]
//   ): void {
//     if (!node) return;

//     if (group?.operator === 'AND' || group?.operator === 'OR') {
//       groupConditions.push(node);
//       return;
//     }

//     if (query?.operator !== undefined) {
//       queryMustShould.push(node);
//     } else {
//       mainMust.push(node);
//     }
//   }

//   private nodeForField(fieldCode: string, innerMust: any[]): any {
//     if (!innerMust?.length) return null;

//     const fieldType = determineFieldType(fieldCode);
//     if (fieldType === 'df') {
//       return {
//         nested: {
//           path: `df_${fieldCode}`,
//           query: { bool: { must: innerMust } }
//         }
//       };
//     }

//     // CF (a LDR) nejsou nested → vrať prostý bool must
//     return { bool: { must: innerMust } };
//   }


//   private buildMultiQuantifierQueryIfPresent(
//     query: MARCQuery,
//     sortField: string | undefined,
//     sortOrder: 'asc' | 'desc' | undefined,
//     searchAgg: boolean,
//     limit: number,
//     from: number,
//     aggFields: MARCField[] = []
//   ): any | null {

//     const quantGroup = query.groups.find(g => (g as any).isQuantifierGroup);
//     if (!quantGroup) return null;

//     const quantFields = (quantGroup.fields || []).filter(f => f.quantifierType);
//     if (!quantFields.length) return null;

//     // 1) nested clauses pro kvantifikátory
//     const allClauses: any[] = [];
//     const quantClauses: any[] = [];
//     const types: string[] = [];
//     const thresholds: number[] = [];

//     quantFields.forEach((f, idx) => {
//       const t = f.quantifierType as string;

//       if (t === 'all') {
//         const allClause = this.buildAllQuantifierClause(f);
//         console.log(allClause);

//         if (allClause) allClauses.push(allClause);
//         return;
//       }

//       const clause = this.buildQuantifierNestedClause(f, idx);
//       if (!clause) return;

//       quantClauses.push(clause);
//       types.push(t);

//       if (t === 'greater-than' || t === 'less-than' || t === 'exactly') {
//         thresholds.push((f.quantifierValue ?? 0) as number);
//       } else {
//         thresholds.push(1);
//       }
//     });


//     if (!quantClauses.length && !allClauses.length) return null;

//     // 2) filter: knihovna + báze + normální groups
//     const filters: any[] = [
//       { term: { 'library.keyword': query.library.toLowerCase() } }
//     ];

//     const baseCodes = Array.isArray((query as any).bases) ? (query as any).bases : [];
//     const normalizedBases = baseCodes
//       .map((b: any) => MARCQuery.normalizeBase(b))
//       .filter((b: any) => !!b && b !== 'ALL');

//     const uniqBases = Array.from(new Set(normalizedBases));

//     if (uniqBases.length === 1) {
//       filters.push({ term: { 'base.keyword': uniqBases[0] } });
//     } else if (uniqBases.length > 1) {
//       filters.push({
//         bool: {
//           should: uniqBases.map(b => ({ term: { 'base.keyword': b } })),
//           minimum_should_match: 1
//         }
//       });
//     }
//     const nonQuantFilter = this.buildNonQuantifierFilterQuery(query);
//     if (nonQuantFilter) {
//       filters.push(nonQuantFilter);
//     }

//     if (!searchAgg && aggFields && aggFields.length) {
//       aggFields.forEach(f => {
//         const perRule: any[] = [];

//         const ft = determineFieldType(f.fieldCode);
//         const builder =
//           ft === 'df'
//             ? this.createDfCondition.bind(this)
//             : this.createCfCondition.bind(this);

//         (f.rules || []).forEach(r => {
//           const cond = builder(r, f.fieldCode);
//           if (cond) perRule.push(cond);
//         });

//         const node = this.nodeForField(f.fieldCode, perRule);
//         if (node) {
//           filters.push(node);
//         }
//       });
//     }

//     const aggs = this.buildAggs(query, limit, searchAgg);
//     const sort = this.buildSort(sortField, sortOrder, searchAgg);
//     const size = searchAgg ? 0 : limit;

//     if (quantClauses.length === 0 && allClauses.length > 0) {
//       return {
//         size,
//         from,
//         track_total_hits: true,
//         query: {
//           bool: {
//             filter: [
//               ...filters,
//               ...allClauses
//             ]
//           }
//         },
//         ...(aggs ? { aggs } : {}),
//         ...(sort ? { sort } : {})
//       };
//     }


//     return {
//       size,
//       from,
//       track_total_hits: true,
//       min_score: 1,
//       query: {
//         script_score: {
//           query: {
//             bool: {
//               filter: [
//                 ...filters,
//                 ...allClauses
//               ],

//               must: quantClauses
//             }
//           },
//           script: {
//             source: `
//               int total = (int)_score;
//               int countQ = (int)params.count;

//               def types = params.types;          
//               def thresholds = params.thresholds; 

//               for (int i = 0; i < countQ; i++) {
//                 int c = total % 100;
//                 total = total / 100;

//                 String t = (String)types[i];                      
//                 int thr = ((Number)thresholds[i]).intValue();     

//                 boolean ok;
//                 if (t == 'exists' || t == 'at-least-one') {
//                   ok = (c >= 1);
//                 } else if (t == 'greater-than') {
//                   ok = (c > thr);
//                 } else if (t == 'less-than') {
//                   ok = (c < thr);
//                 } else if (t == 'exactly') {
//                   ok = (c == thr);
//                 } else {
//                   ok = true;
//                 }

//                 if (!ok) {
//                   return 0;
//                 }
//               }

//               return 1;
//             `,
//             params: {
//               count: quantClauses.length,
//               types,
//               thresholds
//             }
//           }

//         }
//       },
//       ...(aggs ? { aggs } : {}),
//       ...(sort ? { sort } : {})
//     };
//   }

//   private buildAllQuantifierClause(field: MARCField): any | null {
//     const fieldType = determineFieldType(field.fieldCode);
//     if (fieldType !== 'df') return null;

//     const nestedPath = `df_${field.fieldCode}`;

//     const perRuleConds: any[] = [];
//     for (const rule of (field.rules || [])) {
//       if (rule.disabled) continue;

//       const cond = this.createDfCondition(rule, field.fieldCode);
//       if (cond) perRuleConds.push(cond);
//     }

//     if (!perRuleConds.length) return null;

//     const inner = { bool: { must: perRuleConds } };

//     const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };
//     const violating = {
//       nested: {
//         path: nestedPath,
//         query: { bool: { must_not: [inner] } }
//       }
//     };

//     return {
//       bool: {
//         must: [existsAny],
//         must_not: [violating]
//       }
//     };
//   }


//   private buildQuantifierNestedClause(field: MARCField, index: number): any | null {
//     const fieldType = determineFieldType(field.fieldCode);
//     if (fieldType !== 'df') {
//       return null;
//     }

//     const perRuleConds: any[] = [];
//     let anySubfieldExistsMatchAll = false;

//     for (const rule of (field.rules || [])) {
//       if (rule.disabled) continue;

//       const raw = (rule.input ?? '').trim();
//       const sub = (rule.subfieldCode || '').trim();


//       if (!sub && raw === '') {
//         anySubfieldExistsMatchAll = true;
//         break;
//       }

//       const cond = this.createDfCondition(rule, field.fieldCode);
//       if (cond) perRuleConds.push(cond);
//     }

//     const innerQuery = anySubfieldExistsMatchAll
//       ? { match_all: {} }
//       : (perRuleConds.length
//         ? { bool: { must: perRuleConds } }
//         : { match_all: {} });

//     const weight = Math.pow(100, index);

//     return {
//       nested: {
//         path: `df_${field.fieldCode}`,
//         score_mode: 'sum',
//         query: {
//           function_score: {
//             query: innerQuery,
//             boost_mode: 'replace',
//             score_mode: 'sum',
//             functions: [
//               { weight }
//             ]
//           }
//         }
//       }
//     };
//   }


//   private buildNonQuantifierFilterQuery(query: MARCQuery): any | null {
//     const mainMust: any[] = [];
//     const queryMustShould: any[] = [];

//     (query.groups || []).forEach(group => {
//       if ((group as any).isQuantifierGroup) return;

//       const groupConditions: any[] = [];

//       const pushFieldConds = (fieldCode: string, musts: any[]) => {
//         if (!musts.length) return;
//         const fieldType = determineFieldType(fieldCode);
//         const condNode =
//           fieldType === 'df'
//             ? { nested: { path: `${fieldType}_${fieldCode}`, query: { bool: { must: musts } } } }
//             : { bool: { must: musts } };

//         if (group.operator === 'AND' || group.operator === 'OR') {
//           groupConditions.push(condNode);
//         } else if (group.operator === undefined) {
//           if (query.operator !== undefined) queryMustShould.push(condNode);
//           else mainMust.push(condNode);
//         }
//       };

//       group.fields.forEach(field => {
//         if (field.quantifierType) return; // kvantifikátorové fieldy už zpracováváme jinde

//         const fieldType = determineFieldType(field.fieldCode);

//         if (fieldType === 'cf') {
//           const perRuleConds: any[] = [];

//           field.rules.forEach(rule => {
//             if (rule.expanded) {
//               // zjednodušeně můžeš použít svoji stávající logiku createCfCondition
//               const cond = this.createCfCondition(rule, field.fieldCode);
//               if (cond) perRuleConds.push(cond);
//             } else {
//               const cond = this.createCfCondition(rule, field.fieldCode);
//               if (cond) perRuleConds.push(cond);
//             }
//           });

//           if (perRuleConds.length === 1) {
//             this.pushNode(group, query, perRuleConds[0], mainMust, groupConditions, queryMustShould);
//           } else if (perRuleConds.length > 1) {
//             this.pushNode(group, query, { bool: { must: perRuleConds } }, mainMust, groupConditions, queryMustShould);
//           }

//         } else {
//           const perRuleConds: any[] = [];
//           const extraTopLevelConds: any[] = [];

//           field.rules.forEach(rule => {
//             // tady můžeš reusenout přesně tu logiku, co máš teď ve větvi DF
//             perRuleConds.push(this.createDfCondition(rule, field.fieldCode));
//           });

//           const node = this.nodeForField(field.fieldCode, perRuleConds);
//           if (node) this.pushNode(group, query, node, mainMust, groupConditions, queryMustShould);

//           for (const topCond of extraTopLevelConds) {
//             this.pushNode(group, query, topCond, mainMust, groupConditions, queryMustShould);
//           }
//         }
//       });

//       if (group.operator === 'AND') {
//         const node = { bool: { must: groupConditions } };
//         if (query.operator !== undefined) queryMustShould.push(node);
//         else mainMust.push(node);
//       } else if (group.operator === 'OR') {
//         const node = { bool: { should: groupConditions, minimum_should_match: 1 } };
//         if (query.operator !== undefined) queryMustShould.push(node);
//         else mainMust.push(node);
//       }
//     });

//     if (query.operator === 'AND' && queryMustShould.length) {
//       mainMust.push({ bool: { must: queryMustShould } });
//     } else if (query.operator === 'OR' && queryMustShould.length) {
//       mainMust.push({ bool: { should: queryMustShould, minimum_should_match: 1 } });
//     }

//     if (!mainMust.length) return null;
//     return { bool: { must: mainMust } };
//   }


//   private createCfCondition(rule: MarcRule, fieldCode: string): any {
//     const isLeader = fieldCode.toUpperCase() === 'LDR' || fieldCode.toUpperCase() === 'LEADER';
//     const elasticField = isLeader ? 'leader.keyword' : `cf_${fieldCode}.keyword`;
//     const rawInput = (rule.input ?? '');

//     const withComparison = (q: any) => {
//       if (rule.comparison === 'equals') return q;
//       return { bool: { must_not: [q] } };
//     };

//     // 1) prázdný input => existence / neexistence pole
//     if (!rawInput) {
//       const existsCond = { exists: { field: elasticField } };
//       return withComparison(existsCond);
//     }

//     // 2) regex mód – respektuj indexy (subfieldCode = "from" nebo "from-to")
//     if ((rule as any).regex === true) {
//       const fromTo = (rule.subfieldCode || '').split('-').map(s => parseInt(s, 10));
//       const hasFrom = Number.isFinite(fromTo[0]);
//       const fromIndex = hasFrom ? fromTo[0] : NaN;
//       const hasTo = Number.isFinite(fromTo[1]);
//       const toIndex = hasTo ? fromTo[1] : NaN;

//       let pattern: string;

//       if (hasFrom && !hasTo) {
//         pattern = `.{${fromIndex}}(${rawInput})`;
//       } else if (hasFrom && hasTo && toIndex >= fromIndex) {
//         pattern = `.{${fromIndex}}(${rawInput}).*`;
//       } else {
//         pattern = rawInput;
//       }

//       const reQ = { regexp: { [elasticField]: { value: pattern, flags: 'NONE', case_insensitive: false } } };
//       return withComparison(reQ);
//     }


//     // 3) přesná shoda v uvozovkách
//     const m = rawInput.match(/^"(.*)"$/);
//     if (m) {
//       const exact = m[1];
//       const termQ = { term: { [elasticField]: exact } };
//       return withComparison(termQ);
//     }

//     const fromTo = (rule.subfieldCode || '').split('-').map(s => parseInt(s, 10));
//     const fromIndex = Number.isFinite(fromTo[0]) ? fromTo[0] : NaN;

//     if (isNaN(fromIndex)) {
//       const trimmed = rawInput.trim();
//       const value = trimmed.includes('*') ? trimmed : `*${trimmed}*`;

//       const wcQ = { wildcard: { [elasticField]: { value, case_insensitive: !rule.matchCase } } };
//       return withComparison(wcQ);
//     }


//     // s indexem => použij regexp
//     const userPattern = rawInput.replace(/\*/g, '.*');
//     const pattern = `.{${fromIndex}}${userPattern}.*`;
//     const reQ = { regexp: { [elasticField]: { value: pattern, flags: 'NONE', case_insensitive: !rule.matchCase } } };
//     return withComparison(reQ);
//   }

//   private createDfCondition(rule: MarcRule, fieldCode: string): any {
//     const fieldPath = `df_${fieldCode}.${rule.subfieldCode}.keyword`;
//     let raw = (rule.input ?? '').trim();

//     // indikátory mají v ES "_" prefix
//     if (rule.subfieldCode === 'ind_1' || rule.subfieldCode === 'ind_2') {
//       raw = raw ? ('_' + raw) : raw;
//     }

//     // 1) prázdný vstup = existence / neexistence
//     if (raw === '') {
//       const existsQ = { exists: { field: fieldPath } };
//       if (rule.comparison === 'equals') return existsQ;
//       return { bool: { must_not: [existsQ] } };
//     }

//     // 2) regex 
//     if ((rule as any).regex === true) {
//       const reQ = { regexp: { [fieldPath]: { value: raw, flags: 'NONE', case_insensitive: false } } };
//       if (rule.comparison === 'equals') return reQ;
//       return { bool: { must_not: [reQ] } };
//     }

//     // 3) přesná shoda v uvozovkách ""
//     const m = raw.match(/^"(.*)"$/);
//     if (m) {
//       const exact = m[1];
//       const termQ = { term: { [fieldPath]: exact } };
//       if (rule.comparison === 'equals') return termQ;
//       return { bool: { must_not: [termQ] } };
//     }

//     let q: any;
//     if (raw.includes('*')) {
//       q = { wildcard: { [fieldPath]: { value: raw, case_insensitive: !rule.matchCase } } };
//     } else {
//       q = { wildcard: { [fieldPath]: { value: `*${raw}*`, case_insensitive: !rule.matchCase } } };
//     }

//     if (rule.comparison === 'equals') return q;
//     return { bool: { must_not: [q] } };
//   }

//   private buildAggs(query: MARCQuery, limit: number, searchAgg: boolean): any | undefined {
//     if (!searchAgg) return undefined;

//     const selectedAggs = [query.aggregation1, query.aggregation2, query.aggregation3]
//       .filter(agg => {
//         if (!agg || !agg.userSelected || !agg.fieldCode?.trim()) return false;
//         const type = determineFieldType(agg.fieldCode);
//         if (type === 'df' && !agg.subfieldCode?.trim()) return false;
//         return true;
//       });

//     if (!selectedAggs.length) return undefined;

//     const rootDummy: any = { aggs: {} };
//     let currentPointer = rootDummy;
//     let currentContext = 'root';

//     selectedAggs.forEach((agg, index) => {
//       const isLdr = agg.fieldCode.toUpperCase() === 'LDR' || agg.fieldCode.toUpperCase() === 'LEADER';
//       const fieldType = determineFieldType(agg.fieldCode);

//       const esField = isLdr ? 'leader.keyword' :
//         fieldType === 'cf' ? `cf_${agg.fieldCode}.keyword` :
//           `df_${agg.fieldCode}.${agg.subfieldCode}.keyword`;

//       const aggName = isLdr ? 'leader' :
//         fieldType === 'cf' ? `cf_${agg.fieldCode}` :
//           `df_${agg.fieldCode}.${agg.subfieldCode}`;

//       const baseAgg = { terms: { field: esField, size: limit } };

//       if (fieldType === 'cf' || isLdr) {
//         if (currentContext !== 'root') {
//           currentPointer.aggs = currentPointer.aggs || {};
//           currentPointer.aggs['to_root'] = { reverse_nested: {} };
//           currentPointer = currentPointer.aggs['to_root'];
//           currentContext = 'root';
//         }

//         currentPointer.aggs = currentPointer.aggs || {};
//         currentPointer.aggs[aggName] = baseAgg;
//         currentPointer = currentPointer.aggs[aggName];

//       } else {
//         const targetContext = `df_${agg.fieldCode}`;

//         if (currentContext !== targetContext) {
//           if (currentContext !== 'root') {
//             currentPointer.aggs = currentPointer.aggs || {};
//             currentPointer.aggs['to_root'] = { reverse_nested: {} };
//             currentPointer = currentPointer.aggs['to_root'];
//           }

//           currentPointer.aggs = currentPointer.aggs || {};
//           currentPointer.aggs[`${targetContext}_nested`] = {
//             nested: { path: targetContext }
//           };
//           currentPointer = currentPointer.aggs[`${targetContext}_nested`];
//           currentContext = targetContext;
//         }

//         currentPointer.aggs = currentPointer.aggs || {};
//         currentPointer.aggs[aggName] = baseAgg;
//         currentPointer = currentPointer.aggs[aggName];
//       }
//     });

//     if (currentContext !== 'root') {
//       currentPointer.aggs = currentPointer.aggs || {};
//       currentPointer.aggs['to_root'] = { reverse_nested: {} };
//     }

//     return Object.keys(rootDummy.aggs).length ? rootDummy.aggs : undefined;
//   }

//   private buildSort(sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, searchAgg: boolean): any[] | undefined {
//     if (!sortField || !sortOrder || searchAgg) return undefined;

//     const extractedField = extractFieldCode(sortField);
//     const field = extractedField.toLowerCase() === 'leader' ? 'leader' : extractedField.toUpperCase();
//     const subfield = extractSubfieldCode(sortField);
//     const fieldType = determineFieldType(field);

//     const elasticField =
//       (field === 'leader' ? '' : fieldType + '_') +
//       field +
//       (subfield ? ('.' + subfield) : '') +
//       '.keyword';

//     return [{
//       [elasticField]: {
//         order: sortOrder,
//         ...(fieldType === 'df'
//           ? { nested: { path: `${fieldType}_${field}`, filter: { exists: { field: `${fieldType}_${field}.${subfield}` } } } }
//           : {})
//       }
//     }];
//   }

//   getAutocompleteResults(
//     searchTerm: string,
//     library: string,
//     bases: string[],
//     fullCode: string
//   ): Observable<string[]> {
//     const headers = this.coreApi.authHeader;

//     const extractedField = extractFieldCode(fullCode);
//     const field = extractedField.toLowerCase() === 'leader' ? 'leader' : extractedField.toUpperCase();
//     const subfield = extractSubfieldCode(fullCode);
//     const fieldType = determineFieldType(field);

//     const keywordField = `${field === 'leader' ? '' : fieldType + '_'}${field}.keyword`;

//     const filters: any[] = [{ term: { 'library.keyword': library.toLowerCase() } }];

//     const normalizedBases = (bases || [])
//       .map(b => MARCQuery.normalizeBase(b))
//       .filter(b => !!b && b !== 'ALL');

//     const uniqBases = Array.from(new Set(normalizedBases));

//     if (uniqBases.length === 1) {
//       filters.push({ term: { 'base.keyword': uniqBases[0] } });
//     } else if (uniqBases.length > 1) {
//       filters.push({
//         bool: {
//           should: uniqBases.map(b => ({ term: { 'base.keyword': b } })),
//           minimum_should_match: 1
//         }
//       });
//     }

//     const query: any = { bool: { filter: filters } };

//     const searchRegex = (searchTerm || '').replace(/\*/g, '.*');


//     if (fieldType === 'cf') {
//       const { from, to } = parseRange(subfield);

//       if (!Number.isNaN(from) && searchTerm && searchTerm.trim().length >= 2) {
//         const win = Math.max(1, (Number.isNaN(to) ? 1 : (to - from + 1)));
//         const safe = searchRegex.substring(0, win);
//         const pattern = `.{${from}}${safe}.*`;
//         query.bool.filter.push({ regexp: { [keywordField]: { value: pattern, flags: 'NONE' } } });
//       }

//       const win = !Number.isNaN(from) ? Math.max(1, (Number.isNaN(to) ? 1 : (to - from + 1))) : undefined;
//       const includeRegex = (searchRegex && win) ? `${searchRegex.substring(0, win)}.*` : (searchRegex ? `${searchRegex}.*` : undefined);

//       const sampleAgg: any = {
//         sampler: { shard_size: 5000 },
//         aggs: {}
//       };

//       if (!Number.isNaN(from)) {
//         sampleAgg.aggs[field] = {
//           terms: {
//             script: {
//               lang: 'painless',
//               source: `
//                 if (doc[params.f].size() == 0) return null;
//                 def vRaw = doc[params.f].value;
//                 String v = vRaw instanceof String ? (String)vRaw : vRaw.toString();
//                 int from = (int) params.from;
//                 int to   = (int) params.to;
//                 if (from < 0) from = 0;
//                 int len = v.length();
//                 if (from >= len) return null;
//                 int end;
//                 if (to >= 0) {
//                   int maxEnd = to + 1;
//                   end = (maxEnd < len) ? maxEnd : len;
//                 } else {
//                   end = len;
//                 }
//                 if (end <= from) return null;
//                 return v.substring(from, end);
//               `,
//               params: { f: keywordField, from, to }
//             },
//             size: 20,
//             shard_size: 200,
//             order: { _count: 'desc' },
//             ...(includeRegex ? { include: includeRegex } : {})
//           }
//         };
//       } else {
//         sampleAgg.aggs[field] = {
//           terms: {
//             field: keywordField,
//             size: 20,
//             shard_size: 200,
//             order: { _count: 'desc' },
//             ...(searchRegex ? { include: `${searchRegex}.*` } : {})
//           }
//         };
//       }

//       const body = { size: 0, query, aggs: { sample: sampleAgg } };

//       return this.http.post<any>(
//         `${this.coreApi.baseUrl}/search`,
//         body,
//         { headers }
//       ).pipe(
//         map(res => {
//           const buckets = res.aggregations?.sample?.[field]?.buckets ?? [];
//           return buckets.map((b: any) => String(b.key));
//         }),
//         catchError(err => {
//           console.error('Chyba při autocomplete dotazu (cf):', err);
//           return of([]);
//         })
//       );
//     }

//     const nestedPath = `df_${field}`;
//     const kw = `df_${fullCode}.keyword`;

//     const term = (searchTerm || '').trim();

//     if (term) {
//       query.bool.filter.push({
//         nested: {
//           path: nestedPath,
//           query: {
//             wildcard: {
//               [kw]: { value: `${term}*`, case_insensitive: true }
//             }
//           }
//         }
//       });
//     }

//     const dfTerms = {
//       terms: {
//         field: kw,
//         size: 20,
//         shard_size: 500,
//         order: { _count: 'desc' }
//       }
//     };

//     const nestedAggName = `${nestedPath}_nested`;

//     const nestedAgg: any = {
//       nested: { path: nestedPath },
//       aggs: {}
//     };

//     if (term) {
//       nestedAgg.aggs.only_matching = {
//         filter: {
//           wildcard: {
//             [kw]: { value: `${term}*`, case_insensitive: true }
//           }
//         },
//         aggs: {
//           values: dfTerms
//         }
//       };
//     } else {
//       nestedAgg.aggs.values = dfTerms;
//     }

//     const body = {
//       size: 0,
//       query,
//       aggs: {
//         sample: {
//           sampler: { shard_size: 5000 },
//           aggs: {
//             [nestedAggName]: nestedAgg
//           }
//         }
//       }
//     };

//     return this.http.post<any>(`${this.coreApi.baseUrl}/search`, body, { headers }).pipe(
//       map(res => {
//         const nested = res.aggregations?.sample?.[nestedAggName];

//         const buckets = term
//           ? (nested?.only_matching?.values?.buckets ?? [])
//           : (nested?.values?.buckets ?? []);

//         return buckets.map((b: any) => String(b.key));
//       }),
//       catchError(err => {
//         console.error('Chyba při autocomplete dotazu (df):', err);
//         return of([]);
//       })
//     );
//   }

// }





import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { EMPTY, Observable, catchError, expand, map, of, reduce } from 'rxjs';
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

  private getDfSearchSuffix(rule: MarcRule): string {
    return rule.matchCase ? '.exact' : '.full';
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

    const baseCodes = Array.isArray((query as any).bases) ? (query as any).bases : [];
    const normalizedBases = baseCodes
      .map((b: any) => MARCQuery.normalizeBase(b))
      .filter((b: any) => !!b && b !== 'ALL');

    const uniqBases = Array.from(new Set(normalizedBases));

    if (uniqBases.length === 1) {
      mainMust.push({ term: { 'base.keyword': uniqBases[0] } });
    } else if (uniqBases.length > 1) {
      mainMust.push({
        bool: {
          should: uniqBases.map(b => ({ term: { 'base.keyword': b } })),
          minimum_should_match: 1
        }
      });
    }

    const multiQuantQuery = this.buildMultiQuantifierQueryIfPresent(
      query,
      sortField,
      sortOrder,
      searchAgg,
      limit,
      from,
      aggFields
    );
    if (multiQuantQuery) {
      return multiQuantQuery;
    }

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

    const queryMustShould: any[] = [];

    query.groups.forEach((group: MARCGroup) => {
      const groupConditions: any[] = [];

      group.fields.forEach(field => {

        if (field.fieldCode.toUpperCase() === 'ALL' || field.fieldCode.toUpperCase() === 'ALL_DF') {
          field.rules.forEach(rule => {
            let raw = (rule.input ?? '').trim();
            if (raw) {
              const suffix = this.getDfSearchSuffix(rule);
              const qs = {
                query_string: {
                  query: raw.includes('*') ? raw : `*${raw}*`,
                  fields: [`_all_df${suffix}`],
                  default_operator: "AND",
                  analyze_wildcard: true
                }
              };
              const node = rule.comparison === 'equals' ? qs : { bool: { must_not: [qs] } };
              this.pushNode(group, query, node, mainMust, groupConditions, queryMustShould);
            }
          });
          return;
        }

        const fieldType = determineFieldType(field.fieldCode);

        if (fieldType === 'cf') {
          const perRuleConds: any[] = [];

          field.rules.forEach(rule => {
            if (rule.expanded) {
              const variants = (rule.input || '').split('\n').map(v => v.trim()).filter(Boolean);
              if (variants.length === 0) {
                perRuleConds.push(this.createCfCondition({ ...rule, input: '' } as MarcRule, field.fieldCode));
              } else {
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
                  const fieldPath = `df_${field.fieldCode}.${sub}`;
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

          for (const topCond of extraTopLevelConds) {
            this.pushNode(group, query, topCond, mainMust, groupConditions, queryMustShould);
          }
        }
      });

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

    return { bool: { must: innerMust } };
  }

  private buildMultiQuantifierQueryIfPresent(
    query: MARCQuery,
    sortField: string | undefined,
    sortOrder: 'asc' | 'desc' | undefined,
    searchAgg: boolean,
    limit: number,
    from: number,
    aggFields: MARCField[] = []
  ): any | null {

    const quantGroup = query.groups.find(g => (g as any).isQuantifierGroup);
    if (!quantGroup) return null;

    const quantFields = (quantGroup.fields || []).filter(f => f.quantifierType);
    if (!quantFields.length) return null;

    const allClauses: any[] = [];
    const quantClauses: any[] = [];
    const types: string[] = [];
    const thresholds: number[] = [];

    quantFields.forEach((f, idx) => {
      const t = f.quantifierType as string;

      if (t === 'all') {
        const allClause = this.buildAllQuantifierClause(f);
        if (allClause) allClauses.push(allClause);
        return;
      }

      const clause = this.buildQuantifierNestedClause(f, idx);
      if (!clause) return;

      quantClauses.push(clause);
      types.push(t);

      if (t === 'greater-than' || t === 'less-than' || t === 'exactly') {
        thresholds.push((f.quantifierValue ?? 0) as number);
      } else {
        thresholds.push(1);
      }
    });

    if (!quantClauses.length && !allClauses.length) return null;

    const filters: any[] = [
      { term: { 'library.keyword': query.library.toLowerCase() } }
    ];

    const baseCodes = Array.isArray((query as any).bases) ? (query as any).bases : [];
    const normalizedBases = baseCodes
      .map((b: any) => MARCQuery.normalizeBase(b))
      .filter((b: any) => !!b && b !== 'ALL');

    const uniqBases = Array.from(new Set(normalizedBases));

    if (uniqBases.length === 1) {
      filters.push({ term: { 'base.keyword': uniqBases[0] } });
    } else if (uniqBases.length > 1) {
      filters.push({
        bool: {
          should: uniqBases.map(b => ({ term: { 'base.keyword': b } })),
          minimum_should_match: 1
        }
      });
    }
    const nonQuantFilter = this.buildNonQuantifierFilterQuery(query);
    if (nonQuantFilter) {
      filters.push(nonQuantFilter);
    }

    if (!searchAgg && aggFields && aggFields.length) {
      aggFields.forEach(f => {
        const perRule: any[] = [];

        const ft = determineFieldType(f.fieldCode);
        const builder =
          ft === 'df'
            ? this.createDfCondition.bind(this)
            : this.createCfCondition.bind(this);

        (f.rules || []).forEach(r => {
          const cond = builder(r, f.fieldCode);
          if (cond) perRule.push(cond);
        });

        const node = this.nodeForField(f.fieldCode, perRule);
        if (node) {
          filters.push(node);
        }
      });
    }

    const aggs = this.buildAggs(query, limit, searchAgg);
    const sort = this.buildSort(sortField, sortOrder, searchAgg);
    const size = searchAgg ? 0 : limit;

    if (quantClauses.length === 0 && allClauses.length > 0) {
      return {
        size,
        from,
        track_total_hits: true,
        query: {
          bool: {
            filter: [
              ...filters,
              ...allClauses
            ]
          }
        },
        ...(aggs ? { aggs } : {}),
        ...(sort ? { sort } : {})
      };
    }

    return {
      size,
      from,
      track_total_hits: true,
      min_score: 1,
      query: {
        script_score: {
          query: {
            bool: {
              filter: [
                ...filters,
                ...allClauses
              ],
              must: quantClauses
            }
          },
          script: {
            source: `
              int total = (int)_score;
              int countQ = (int)params.count;
          
              def types = params.types;          
              def thresholds = params.thresholds; 
          
              for (int i = 0; i < countQ; i++) {
                int c = total % 100;
                total = total / 100;
          
                String t = (String)types[i];                      
                int thr = ((Number)thresholds[i]).intValue();     
          
                boolean ok;
                if (t == 'exists' || t == 'at-least-one') {
                  ok = (c >= 1);
                } else if (t == 'greater-than') {
                  ok = (c > thr);
                } else if (t == 'less-than') {
                  ok = (c < thr);
                } else if (t == 'exactly') {
                  ok = (c == thr);
                } else {
                  ok = true;
                }
          
                if (!ok) {
                  return 0;
                }
              }
          
              return 1;
            `,
            params: {
              count: quantClauses.length,
              types,
              thresholds
            }
          }
        }
      },
      ...(aggs ? { aggs } : {}),
      ...(sort ? { sort } : {})
    };
  }

  private buildAllQuantifierClause(field: MARCField): any | null {
    const fieldType = determineFieldType(field.fieldCode);
    if (fieldType !== 'df') return null;

    const nestedPath = `df_${field.fieldCode}`;

    const perRuleConds: any[] = [];
    for (const rule of (field.rules || [])) {
      if (rule.disabled) continue;

      const cond = this.createDfCondition(rule, field.fieldCode);
      if (cond) perRuleConds.push(cond);
    }

    if (!perRuleConds.length) return null;

    const inner = { bool: { must: perRuleConds } };

    const existsAny = { nested: { path: nestedPath, query: { match_all: {} } } };
    const violating = {
      nested: {
        path: nestedPath,
        query: { bool: { must_not: [inner] } }
      }
    };

    return {
      bool: {
        must: [existsAny],
        must_not: [violating]
      }
    };
  }

  private buildQuantifierNestedClause(field: MARCField, index: number): any | null {
    const fieldType = determineFieldType(field.fieldCode);
    if (fieldType !== 'df') {
      return null;
    }

    const perRuleConds: any[] = [];
    let anySubfieldExistsMatchAll = false;

    for (const rule of (field.rules || [])) {
      if (rule.disabled) continue;

      const raw = (rule.input ?? '').trim();
      const sub = (rule.subfieldCode || '').trim();

      if (!sub && raw === '') {
        anySubfieldExistsMatchAll = true;
        break;
      }

      const cond = this.createDfCondition(rule, field.fieldCode);
      if (cond) perRuleConds.push(cond);
    }

    const innerQuery = anySubfieldExistsMatchAll
      ? { match_all: {} }
      : (perRuleConds.length
        ? { bool: { must: perRuleConds } }
        : { match_all: {} });

    const weight = Math.pow(100, index);

    return {
      nested: {
        path: `df_${field.fieldCode}`,
        score_mode: 'sum',
        query: {
          function_score: {
            query: innerQuery,
            boost_mode: 'replace',
            score_mode: 'sum',
            functions: [
              { weight }
            ]
          }
        }
      }
    };
  }

  private buildNonQuantifierFilterQuery(query: MARCQuery): any | null {
    const mainMust: any[] = [];
    const queryMustShould: any[] = [];

    (query.groups || []).forEach(group => {
      if ((group as any).isQuantifierGroup) return;

      const groupConditions: any[] = [];

      group.fields.forEach(field => {
        if (field.quantifierType) return;

        const fieldType = determineFieldType(field.fieldCode);

        if (fieldType === 'cf') {
          const perRuleConds: any[] = [];

          field.rules.forEach(rule => {
            const cond = this.createCfCondition(rule, field.fieldCode);
            if (cond) perRuleConds.push(cond);
          });

          if (perRuleConds.length === 1) {
            this.pushNode(group, query, perRuleConds[0], mainMust, groupConditions, queryMustShould);
          } else if (perRuleConds.length > 1) {
            this.pushNode(group, query, { bool: { must: perRuleConds } }, mainMust, groupConditions, queryMustShould);
          }

        } else {
          const perRuleConds: any[] = [];
          const extraTopLevelConds: any[] = [];

          field.rules.forEach(rule => {
            perRuleConds.push(this.createDfCondition(rule, field.fieldCode));
          });

          const node = this.nodeForField(field.fieldCode, perRuleConds);
          if (node) this.pushNode(group, query, node, mainMust, groupConditions, queryMustShould);

          for (const topCond of extraTopLevelConds) {
            this.pushNode(group, query, topCond, mainMust, groupConditions, queryMustShould);
          }
        }
      });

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

    if (query.operator === 'AND' && queryMustShould.length) {
      mainMust.push({ bool: { must: queryMustShould } });
    } else if (query.operator === 'OR' && queryMustShould.length) {
      mainMust.push({ bool: { should: queryMustShould, minimum_should_match: 1 } });
    }

    if (!mainMust.length) return null;
    return { bool: { must: mainMust } };
  }

  private createCfCondition(rule: MarcRule, fieldCode: string): any {
    const isLeader = fieldCode.toUpperCase() === 'LDR' || fieldCode.toUpperCase() === 'LEADER';
    const elasticField = isLeader ? 'leader.keyword' : `cf_${fieldCode}.keyword`;
    const rawInput = (rule.input ?? '');

    const withComparison = (q: any) => {
      if (rule.comparison === 'equals') return q;
      return { bool: { must_not: [q] } };
    };

    if (!rawInput) {
      const existsCond = { exists: { field: elasticField } };
      return withComparison(existsCond);
    }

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

    const m = rawInput.match(/^"(.*)"$/);
    if (m) {
      const exact = m[1];
      const termQ = { term: { [elasticField]: exact } };
      return withComparison(termQ);
    }

    const fromTo = (rule.subfieldCode || '').split('-').map(s => parseInt(s, 10));
    const fromIndex = Number.isFinite(fromTo[0]) ? fromTo[0] : NaN;

    if (isNaN(fromIndex)) {
      const trimmed = rawInput.trim();
      const value = trimmed.includes('*') ? trimmed : `*${trimmed}*`;

      const wcQ = { wildcard: { [elasticField]: { value, case_insensitive: !rule.matchCase } } };
      return withComparison(wcQ);
    }

    const userPattern = rawInput.replace(/\*/g, '.*');
    const pattern = `.{${fromIndex}}${userPattern}.*`;
    const reQ = { regexp: { [elasticField]: { value: pattern, flags: 'NONE', case_insensitive: !rule.matchCase } } };
    return withComparison(reQ);
  }

  private createDfCondition(rule: MarcRule, fieldCode: string): any {
    let raw = (rule.input ?? '').trim();
    const sub = (rule.subfieldCode || '').trim() || '*';

    if (sub === 'ind_1' || sub === 'ind_2') {
      raw = raw ? ('_' + raw) : raw;
    }

    if ((rule as any).regex === true) {
      const regexSub = sub === '*' ? 'a' : sub;
      const fieldPathKw = `df_${fieldCode}.${regexSub}.keyword`;
      const reQ = { regexp: { [fieldPathKw]: { value: raw, flags: 'NONE', case_insensitive: !rule.matchCase } } };
      return rule.comparison === 'equals' ? reQ : { bool: { must_not: [reQ] } };
    }

    if (raw === '') {
      const existsQ = { exists: { field: `df_${fieldCode}.${sub}` } };
      return rule.comparison === 'equals' ? existsQ : { bool: { must_not: [existsQ] } };
    }

    const mExact = raw.match(/^"(.*)"$/);
    if (mExact) {
      const exactValue = mExact[1];

      const targetSuffix = rule.matchCase ? '.keyword' : '.keyword_full';
      const searchValue = rule.matchCase
        ? exactValue
        : exactValue.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

      const fieldPath = `df_${fieldCode}.${sub}${targetSuffix}`;

      const termQ = { term: { [fieldPath]: searchValue } };
      return rule.comparison === 'equals' ? termQ : { bool: { must_not: [termQ] } };
    }

    let queryStringStr = raw;
    let isWildcardSearch = false;
    let targetSuffix = '';

    const escapedRaw = raw.replace(/([\+\-\=\&\|\>\<\!\(\)\{\}\[\]\^\"\~\:\/\\])/g, "\\$1");
    const hasWildcard = escapedRaw.includes('*') || escapedRaw.includes('?');
    const hasSpace = escapedRaw.includes(' ');

    if (hasWildcard) {
      queryStringStr = escapedRaw;
      isWildcardSearch = true;

      if (rule.matchCase) {
        targetSuffix = '.keyword';
      } else {
        targetSuffix = '.keyword_full';
        queryStringStr = queryStringStr.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      }
    } else if (hasSpace) {
      queryStringStr = escapedRaw;
      targetSuffix = this.getDfSearchSuffix(rule);
    } else {
      queryStringStr = `*${escapedRaw}*`;
      isWildcardSearch = true;

      if (rule.matchCase) {
        targetSuffix = '.keyword';
      } else {
        targetSuffix = '.keyword_full';
        queryStringStr = queryStringStr.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      }
    }

    if (isWildcardSearch && targetSuffix.includes('keyword')) {
      queryStringStr = queryStringStr.replace(/ /g, '\\ ');
    }

    const fieldPath = `df_${fieldCode}.${sub}${targetSuffix}`;

    const q = {
      query_string: {
        query: queryStringStr,
        fields: [fieldPath],
        default_operator: "AND",
        analyze_wildcard: !isWildcardSearch,
        ...(sub === '*' ? { type: 'cross_fields' } : {})
      }
    };

    return rule.comparison === 'equals' ? q : { bool: { must_not: [q] } };
  }

  private buildAggs(query: MARCQuery, limit: number, searchAgg: boolean): any | undefined {
    if (!searchAgg) return undefined;

    const selectedAggs = [query.aggregation1, query.aggregation2, query.aggregation3]
      .filter(agg => {
        if (!agg || !agg.userSelected || !agg.fieldCode?.trim()) return false;
        const type = determineFieldType(agg.fieldCode);
        if (type === 'df' && !agg.subfieldCode?.trim()) return false;
        return true;
      });

    if (!selectedAggs.length) return undefined;

    const rootDummy: any = { aggs: {} };
    let currentPointer = rootDummy;
    let currentContext = 'root';

    selectedAggs.forEach((agg, index) => {
      const isLdr = agg.fieldCode.toUpperCase() === 'LDR' || agg.fieldCode.toUpperCase() === 'LEADER';
      const fieldType = determineFieldType(agg.fieldCode);

      const esField = isLdr ? 'leader.keyword' :
        fieldType === 'cf' ? `cf_${agg.fieldCode}.keyword` :
          `df_${agg.fieldCode}.${agg.subfieldCode}.keyword`;

      const aggName = isLdr ? 'leader' :
        fieldType === 'cf' ? `cf_${agg.fieldCode}` :
          `df_${agg.fieldCode}.${agg.subfieldCode}`;

      const baseAgg = { terms: { field: esField, size: limit } };

      if (fieldType === 'cf' || isLdr) {
        if (currentContext !== 'root') {
          currentPointer.aggs = currentPointer.aggs || {};
          currentPointer.aggs['to_root'] = { reverse_nested: {} };
          currentPointer = currentPointer.aggs['to_root'];
          currentContext = 'root';
        }

        currentPointer.aggs = currentPointer.aggs || {};
        currentPointer.aggs[aggName] = baseAgg;
        currentPointer = currentPointer.aggs[aggName];

      } else {
        const targetContext = `df_${agg.fieldCode}`;

        if (currentContext !== targetContext) {
          if (currentContext !== 'root') {
            currentPointer.aggs = currentPointer.aggs || {};
            currentPointer.aggs['to_root'] = { reverse_nested: {} };
            currentPointer = currentPointer.aggs['to_root'];
          }

          currentPointer.aggs = currentPointer.aggs || {};
          currentPointer.aggs[`${targetContext}_nested`] = {
            nested: { path: targetContext }
          };
          currentPointer = currentPointer.aggs[`${targetContext}_nested`];
          currentContext = targetContext;
        }

        currentPointer.aggs = currentPointer.aggs || {};
        currentPointer.aggs[aggName] = baseAgg;
        currentPointer = currentPointer.aggs[aggName];
      }
    });

    if (currentContext !== 'root') {
      currentPointer.aggs = currentPointer.aggs || {};
      currentPointer.aggs['to_root'] = { reverse_nested: {} };
    }

    return Object.keys(rootDummy.aggs).length ? rootDummy.aggs : undefined;
  }

  private buildSort(sortField: string | undefined, sortOrder: 'asc' | 'desc' | undefined, searchAgg: boolean): any[] | undefined {
    if (!sortField || !sortOrder || searchAgg) return undefined;

    const extractedField = extractFieldCode(sortField);
    const field = extractedField.toLowerCase() === 'leader' ? 'leader' : extractedField.toUpperCase();
    const subfield = extractSubfieldCode(sortField);
    const fieldType = determineFieldType(field);

    const elasticField = field === 'leader' ? 'leader.keyword' :
      fieldType === 'cf' ? `cf_${field}.keyword` :
        `df_${field}.${subfield}.keyword`;

    return [{
      [elasticField]: {
        order: sortOrder,
        ...(fieldType === 'df'
          ? { nested: { path: `${fieldType}_${field}`, filter: { exists: { field: `${fieldType}_${field}.${subfield}` } } } }
          : {})
      }
    }];
  }

  getAutocompleteResults(
    searchTerm: string,
    library: string,
    bases: string[],
    fullCode: string
  ): Observable<string[]> {
    const headers = this.coreApi.authHeader;

    const extractedField = extractFieldCode(fullCode);
    const field = extractedField.toLowerCase() === 'leader' ? 'leader' : extractedField.toUpperCase();
    const subfield = extractSubfieldCode(fullCode);
    const fieldType = determineFieldType(field);

    const keywordField = field === 'leader' ? 'leader.keyword' :
      fieldType === 'cf' ? `cf_${field}.keyword` :
        `df_${field}.${subfield}.keyword`;

    const filters: any[] = [{ term: { 'library.keyword': library.toLowerCase() } }];

    const normalizedBases = (bases || [])
      .map(b => MARCQuery.normalizeBase(b))
      .filter(b => !!b && b !== 'ALL');

    const uniqBases = Array.from(new Set(normalizedBases));

    if (uniqBases.length === 1) {
      filters.push({ term: { 'base.keyword': uniqBases[0] } });
    } else if (uniqBases.length > 1) {
      filters.push({
        bool: {
          should: uniqBases.map(b => ({ term: { 'base.keyword': b } })),
          minimum_should_match: 1
        }
      });
    }

    const query: any = { bool: { filter: filters } };

    const searchRegex = (searchTerm || '').replace(/\*/g, '.*');

    if (fieldType === 'cf') {
      const { from, to } = parseRange(subfield);

      if (!Number.isNaN(from) && searchTerm && searchTerm.trim().length >= 2) {
        const win = Math.max(1, (Number.isNaN(to) ? 1 : (to - from + 1)));
        const safe = searchRegex.substring(0, win);
        const pattern = `.{${from}}${safe}.*`;
        query.bool.filter.push({ regexp: { [keywordField]: { value: pattern, flags: 'NONE' } } });
      }

      const win = !Number.isNaN(from) ? Math.max(1, (Number.isNaN(to) ? 1 : (to - from + 1))) : undefined;
      const includeRegex = (searchRegex && win) ? `${searchRegex.substring(0, win)}.*` : (searchRegex ? `${searchRegex}.*` : undefined);

      const sampleAgg: any = {
        sampler: { shard_size: 5000 },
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
    const kw = keywordField;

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

    const nestedAggName = `${nestedPath}_nested`;

    const nestedAgg: any = {
      nested: { path: nestedPath },
      aggs: {}
    };

    if (term) {
      nestedAgg.aggs.only_matching = {
        filter: {
          wildcard: {
            [kw]: { value: `${term}*`, case_insensitive: true }
          }
        },
        aggs: {
          values: dfTerms
        }
      };
    } else {
      nestedAgg.aggs.values = dfTerms;
    }

    const body = {
      size: 0,
      query,
      aggs: {
        sample: {
          sampler: { shard_size: 5000 },
          aggs: {
            [nestedAggName]: nestedAgg
          }
        }
      }
    };

    return this.http.post<any>(`${this.coreApi.baseUrl}/search`, body, { headers }).pipe(
      map(res => {
        const nested = res.aggregations?.sample?.[nestedAggName];

        const buckets = term
          ? (nested?.only_matching?.values?.buckets ?? [])
          : (nested?.values?.buckets ?? []);

        return buckets.map((b: any) => String(b.key));
      }),
      catchError(err => {
        console.error('Chyba při autocomplete dotazu (df):', err);
        return of([]);
      })
    );
  }

}