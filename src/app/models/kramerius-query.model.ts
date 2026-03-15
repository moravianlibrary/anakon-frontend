import { StructuredDropdownGroup, TranslateDropdownItem } from "./structured-dropdown-group.model";

export class KrameriusQuery {
    id: string;
    created: string;
    lastModified: string;
    label: string;
    groups: KrameriusGroup[];
    operator: 'AND' | 'OR' | undefined;
    libraryCode: string;
    rows: string;
    librariesCodes: string[];
    columns: string;
    tableFields: string[];
    modifiedAfterSearch: boolean;
    showTranslatedColumns: boolean;
    showTranslatedRows: boolean;

    constructor(
        id: string,
        created: string,
        lastModified: string,
        label: string,
        groups: KrameriusGroup[],
        operator: 'AND' | 'OR' | undefined,
        libraryCode: string,
        rows: string,
        librariesCodes: string[],
        columns: string,
        tableFields: string[],
        modifiedAfterSearch: boolean = false,
        showTranslatedColumns: boolean = false,
        showTranslatedRows: boolean = false
    ) {
        this.id = id;
        this.created = created;
        this.lastModified = lastModified;
        this.label = label;
        this.groups = groups;
        this.operator = operator;
        this.libraryCode = libraryCode;
        this.rows = rows;
        this.librariesCodes = librariesCodes;
        this.columns = columns;
        this.tableFields = tableFields;
        this.modifiedAfterSearch = modifiedAfterSearch;
        this.showTranslatedColumns = showTranslatedColumns;
        this.showTranslatedRows = showTranslatedRows;
    }

    static fromJson(json: any): KrameriusQuery {
        const raw = json?.query ?? {};
        const parsed = ((): any => {
            if (typeof raw === 'string') {
                try { return JSON.parse(raw); } catch { return {}; }
            }
            return (raw && typeof raw === 'object') ? raw : {};
        })();

        const groups = Array.isArray(parsed.groups)
            ? KrameriusGroup.fromJsonArray(parsed.groups)
            : [];

        const tableFields = Array.isArray(parsed.tableFields) ? parsed.tableFields : [];
        const librariesCodes = Array.isArray(parsed.librariesCodes) ? parsed.librariesCodes : [];

        return new KrameriusQuery(
            json.id ?? parsed.id ?? '',
            json.created ?? parsed.created ?? '',
            json.lastModified ?? json.last_modified ?? parsed.lastModified ?? '',
            json.label ?? parsed.label ?? '',
            groups,
            (parsed.operator as ('AND' | 'OR' | undefined)) ?? undefined,
            parsed.libraryCode ?? '',
            parsed.rows ?? '',
            librariesCodes,
            parsed.columns ?? '',
            tableFields,
            Boolean(parsed.modifiedAfterSearch),
            Boolean(parsed.showTranslatedColumns),
            Boolean(parsed.showTranslatedRows)
        );
    }

    static fromJsonArray(arr: any[]): KrameriusQuery[] {
        return (arr ?? []).map(item => KrameriusQuery.fromJson(item));
    }

}

export class KrameriusGroup {
    id: string;
    rules: KrameriusRule[];
    operator: 'AND' | 'OR' | undefined;

    constructor(id: string, rules: KrameriusRule[], operator: 'AND' | 'OR' | undefined) {
        this.id = id;
        this.rules = rules;
        this.operator = operator;
    }

    static fromJson(json: any): KrameriusGroup {
        const rules = Array.isArray(json?.rules) ? json.rules.map((r: any) => KrameriusRule.fromJson(r)) : [];
        return new KrameriusGroup(json?.id ?? '', rules, json?.operator as ('AND' | 'OR' | undefined));
    }

    static fromJsonArray(jsonArray: any[]): KrameriusGroup[] {
        return jsonArray.map((groupJson: any) => KrameriusGroup.fromJson(groupJson));
    }
}

export type KrameriusInputType = 'text' | 'dropdown' | 'autocompleter' | 'number' | 'toggle' | 'date' | 'range:number' | 'range:date';

export type KrameriusValueType = 'string' | 'boolean' | 'int' | 'date';


export class KrameriusRule {
    id: string;
    key: string;
    inputType: KrameriusInputType;
    isRange: boolean;
    value: any;
    input: string;
    comparison: 'equals' | 'not-equals';
    regex: boolean;
    userSelected: boolean;
    disabled: boolean;
    showTranslatedKey: boolean;
    showTranslatedValue: boolean;
    valueOptions?: TranslateDropdownItem[];

    constructor(
        id: string,
        key: string,
        inputType: KrameriusInputType,
        isRange: boolean,
        value: any,
        input: string,
        comparison: 'equals' | 'not-equals',
        regex: boolean = false,
        disabled: boolean = false,
        showTranslatedKey = false,
        showTranslatedValue = false,
        userSelected: boolean = false
    ) {
        this.id = id;
        this.key = key;
        this.inputType = inputType;
        this.isRange = isRange;
        this.value = value;
        this.input = input;
        this.comparison = comparison;
        this.regex = regex;
        this.disabled = disabled;
        this.showTranslatedKey = showTranslatedKey;
        this.showTranslatedValue = showTranslatedValue;
        this.userSelected = userSelected;
    }

    static fromJson(json: any): KrameriusRule {
        return new KrameriusRule(
            json?.id ?? '',
            json?.key ?? '',
            json?.inputType as KrameriusInputType,
            json?.isRange ?? false,
            json?.value ?? '',
            json?.input ?? '',
            (json?.comparison as ('equals' | 'not-equals')) ?? 'equals',
            (json?.regex === true || json?.regex === 'true') ? true : false,
            (json?.disabled === true || json?.disabled === 'true') ? true : false,
            (json?.showTranslatedKey === true || json?.showTranslatedKey === 'true') ? true : false,
            (json?.showTranslatedValue === true || json?.showTranslatedValue === 'true') ? true : false,
            Boolean(json?.userSelected)
        );
    }
}


export interface RuleDefinition {
    /** Typ vstupu, který se má po výběru klíče zobrazit */
    inputType: KrameriusInputType;
    /** Typ uložené hodnoty */
    valueType: KrameriusValueType;
    /** Jedinečný kód – ten se ukládá do KrameriusRule.key */
    code: string;
    iconLeft: string;
    /** Zda jde vstup zobrazit jako rozsah dvou hodnot */
    isRange: boolean;
    /** Zda jdou hodnoty pole aggregovat */
    isAgg: boolean;
    /** Je pole analyzované (text_*), tedy tokenizované? */
    isAnalyzed?: boolean;
    /** Zda překládat pole */
    translate: boolean;
    /** Nezobrazovat kód bez překladu (např. u Obsahuje souřadnice) */
    hideAsCode?: boolean;
    /** Dovoluje spolehlivě Solr wildcardy (*, ?) bez uvozovek? (typicky string) */
    supportsWildcards?: boolean;
    /**
     * Zdroj hodnot pro následný dropdown / autocompleter
     *  - 'static'  … výčtové hodnoty jsou v paměti
     *  - 'dynamic' … volá se API (url závislá na knihovně)
     *  - 'none'    … klíč nevyžaduje seznam (např. free‑text)
     */
    valueSource: 'static' | 'dynamic' | 'none';
    /** (volitelné) Statické položky pro dropdown – stejné schema jako TranslateDropdownItem */
    staticOptions?: TranslateDropdownItem[];
}





