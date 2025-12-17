import { Injectable } from '@angular/core';
import { RuleDefinition } from '../models/kramerius-query.model';
import { StructuredDropdownGroup, StructuredDropdownItem } from '../models/structured-dropdown-group.model';
import { Observable, map, of, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { RULE_DEFINITIONS } from './kramerius-rule-definitions';
import { TranslateService } from '@ngx-translate/core';
import { KrameriusLibrary } from '../models/kramerius-library.model';

@Injectable({
  providedIn: 'root'
})
export class KrameriusTranslateService {

  private languageCache: StructuredDropdownItem[] | null = null;

  constructor(
    private http: HttpClient,
    private translate: TranslateService
  ) { }

  loadStaticLanguages(): Observable<StructuredDropdownItem[]> {
    if (this.languageCache) {
      return of(this.languageCache);
    }

    return this.http.get<string[]>('assets/languages.json').pipe(
      map((codes) =>
        (codes || [])
          .filter(code => !!code && code.trim() !== '')
          .sort((a, b) => a.localeCompare(b, 'cs', { sensitivity: 'base' }))
          .map(code => ({
            title: `krameriusLanguages.${code}`,
            code: code,
            translate: true
          } as StructuredDropdownItem))
      ),
      tap(items => this.languageCache = items)
    );
  }


  /** Rozdělí definice na přeložitelné a ostatní, a obě množiny seřadí */
  private splitAndSortRuleDefinitions(defs: RuleDefinition[]): {
    translated: RuleDefinition[];
    all: RuleDefinition[];
  } {
    const translated = defs
      .filter(def => def.translate)
      .slice()
      .sort((a, b) => {
        const aLabel = this.translate.instant(`krameriusData.${a.code}`) || a.code;
        const bLabel = this.translate.instant(`krameriusData.${b.code}`) || b.code;
        return aLabel.localeCompare(bLabel, 'cs', { sensitivity: 'base' });
      });

    const all = defs
      .slice()
      .sort((a, b) => a.code.localeCompare(b.code, 'cs', { sensitivity: 'base' }));

    return { translated, all };
  }

  getFieldLabel(keyOrCode: string): string {
    if (!keyOrCode) return '';

    if (keyOrCode.startsWith('krameriusData.')) {
      return keyOrCode;
    }

    const def = this.getDefinition(keyOrCode);
    if (!def) {
      return keyOrCode;
    }

    if (def.translate && def.code) {
      return `krameriusData.${def.code}`;
    }

    return def.code || keyOrCode;
  }

  convertLibrariesToDropdownGroups(libraries: KrameriusLibrary[]): StructuredDropdownItem[] {
    const lang = (this.translate.currentLang || 'cs').toLowerCase();

    const items: StructuredDropdownItem[] = [];

    (libraries || []).map(lib => (
      items.push({
        title: (lang.startsWith('en') ? (lib.nameEn || lib.name) : (lib.name || lib.nameEn)) || lib.code,
        code: lib.code,
        iconLeft: '',
        translate: false
      })
    ));

    items.sort((a, b) => (a.title || '').localeCompare((b.title || ''), lang.startsWith('en') ? 'en' : 'cs', { sensitivity: 'base' }));

    return items;
  }


  /** Dropdown pro výběr pole (klíče) – přeložené nahoře, kódy pod nimi */
  getRuleKeyDropdownItems(): StructuredDropdownItem[] {
    const { translated, all } = this.splitAndSortRuleDefinitions(RULE_DEFINITIONS);

    const items: StructuredDropdownItem[] = [];

    translated.forEach(def => {
      items.push({
        title: `krameriusData.${def.code}`,
        code: def.code,
        iconLeft: def.iconLeft,
        translate: true
      });
    });

    all.forEach(def => {
      items.push({
        title: def.code,
        code: '',
        iconLeft: def.iconLeft,
        translate: false
      });
    });

    return items;
  }

  /**  Vrátí definice pro aggregační dropdown */
  getRuleKeyDropdownItemsAgg(): StructuredDropdownItem[] {
    const aggDefs = RULE_DEFINITIONS.filter(def => def.isAgg);
    const { translated, all } = this.splitAndSortRuleDefinitions(aggDefs);

    const items: StructuredDropdownItem[] = [];

    translated.forEach(def => {
      items.push({
        title: `krameriusData.${def.code}`,
        code: def.code,
        iconLeft: def.iconLeft,
        translate: true
      });
    });

    all.forEach(def => {
      items.push({
        title: def.code,
        code: '',
        iconLeft: def.iconLeft,
        translate: false
      });
    });

    return items;
  }


  /** Najde definici podle "toho, co máme v ruce" – kód, i18n klíč, nebo starý český název */
  getDefinition(titleOrCode: string): RuleDefinition | undefined {
    if (!titleOrCode) return undefined;

    const byCode = this.getDefinitionByCode(titleOrCode);
    if (byCode) return byCode;

    const prefix = 'krameriusData.';
    if (titleOrCode.startsWith(prefix)) {
      const code = titleOrCode.substring(prefix.length);
      const byPrefixedCode = this.getDefinitionByCode(code);
      if (byPrefixedCode) return byPrefixedCode;
    }

    const target = titleOrCode.toLowerCase();
    return RULE_DEFINITIONS.find(def => {
      const key = def.code;
      if (!key) return false;

      const label = this.translate.instant(`krameriusData.${key}`) || key;
      return label.toLowerCase() === target;
    });
  }

  /** Vrátí definici dle kódu */
  getDefinitionByCode(code: string): RuleDefinition | undefined {
    if (!code || code.trim() === '') return undefined;
    return RULE_DEFINITIONS.find(def => def.code === code);
  }

  private normalizeStaticOptions(
    groups: StructuredDropdownGroup[]
  ): StructuredDropdownItem[] {
    const items: StructuredDropdownItem[] = [];

    (groups || []).forEach(g => {
      (g.groupItems || []).forEach(item => {
        const code = item.code || '';
        items.push({
          code: item.translate ? code : '',
          title: item.translate ? `krameriusData.${code}` : code,
          translate: item.translate,
          iconLeft: item.iconLeft
        });
      });
    });

    return items;
  }


  /** Vrátí (příp. načte) hodnoty pro daný klíč – pro dropdown/autocompleter */
  loadValueOptions(codeOrTitle: string): Observable<StructuredDropdownItem[] | null> {
    const def =
      this.getDefinitionByCode(codeOrTitle) ??
      this.getDefinition(codeOrTitle);

    if (!def) { return of(null); }

    switch (def.valueSource) {
      case 'static':
        if (def.code === 'languages.facet') {
          // jazyky už vracíme jako ploché StructuredDropdownItem[]
          return this.loadStaticLanguages();
        }

        // ostatní statické volby – z group → items
        return of(this.normalizeStaticOptions(def.staticOptions ?? []));
      default:
        return of(null);
    }
  }


}
