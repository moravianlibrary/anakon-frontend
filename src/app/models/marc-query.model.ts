export class MARCQuery {
    id: string;
    created: string;
    lastModified: string;
    label: string;
    groups: MARCGroup[];
    operator: 'AND' | 'OR' | undefined;
    bases: string[];
    library: string;
    aggregation1: MarcAggregation;
    aggregation2: MarcAggregation;
    aggregation3: MarcAggregation;
    tableFields: string[];
    modifiedAfterSearch: boolean;

    constructor(
        id: string,
        created: string,
        lastModified: string,
        label: string,
        groups: MARCGroup[],
        operator: 'AND' | 'OR' | undefined,
        bases: string[],
        library: string,
        aggregation1: MarcAggregation,
        aggregation2: MarcAggregation,
        aggregation3: MarcAggregation,
        tableFields: string[],
        modifiedAfterSearch: boolean = false
    ) {
        this.id = id;
        this.created = created;
        this.lastModified = lastModified;
        this.label = label;
        this.groups = groups;
        this.operator = operator;
        this.bases = bases;
        this.library = library;
        this.aggregation1 = aggregation1;
        this.aggregation2 = aggregation2;
        this.aggregation3 = aggregation3;
        this.tableFields = tableFields;
        this.modifiedAfterSearch = modifiedAfterSearch;
    }
    static normalizeBase(raw: any): string {
        const s = (raw ?? '').toString().trim();
        if (!s) return 'ALL';

        const low = s.toLowerCase();
        if (['všechny báze', 'vše', 'vse', 'all', '*'].includes(low)) return 'ALL';

        return s.toUpperCase();
    }

    static normalizeBases(raw: any): string[] {
        if (Array.isArray(raw)) {
            return raw
                .map(x => MARCQuery.normalizeBase(x))
                .filter(x => !!x);
        }

        const one = MARCQuery.normalizeBase(raw);
        return one ? [one] : [];
    }


    static fromJson(json: any): MARCQuery {
        const parsed = typeof json?.query === 'string' ? JSON.parse(json.query) : (json?.query ?? {});
        const q = parsed.query ?? parsed;

        const groups = Array.isArray(q.groups) ? MARCGroup.fromJsonArray(q.groups) : [];

        const agg1 = MarcAggregation.fromJson(q.aggregation1 ?? { id: 'agg-1', fieldCode: '', subfieldCode: '', userSelected: false });
        const agg2 = MarcAggregation.fromJson(q.aggregation2 ?? { id: 'agg-2', fieldCode: '', subfieldCode: '', userSelected: false });
        const agg3 = MarcAggregation.fromJson(q.aggregation3 ?? { id: 'agg-3', fieldCode: '', subfieldCode: '', userSelected: false });

        const basesRaw = (q.bases !== undefined) ? q.bases : q.base;
        const bases = MARCQuery.normalizeBases(basesRaw);

        return new MARCQuery(
            json.id ?? q.id ?? 'new-query',
            json.created ?? q.created ?? '',
            (json.last_modified ?? json.lastModified ?? q.lastModified ?? '') as string,
            json.label ?? q.label ?? '',
            groups,
            (q.operator as ('AND' | 'OR' | undefined)) ?? undefined,
            bases,
            q.library ?? 'mzk',
            agg1, agg2, agg3,
            Array.isArray(q.tableFields) ? q.tableFields : [],
            Boolean(q.modifiedAfterSearch)
        );
    }

    static fromJsonArray(jsonArray: any[]): MARCQuery[] {
        return jsonArray.map((jsonItem: any) => MARCQuery.fromJson(jsonItem));
    }
}

export class MARCGroup {
    id: string;
    fields: MARCField[];
    operator: 'AND' | 'OR' | undefined;
    isQuantifierGroup?: boolean;

    constructor(
        id: string,
        fields: MARCField[],
        operator: 'AND' | 'OR' | undefined,
        isQuantifierGroup: boolean = false
    ) {
        this.id = id;
        this.fields = fields;
        this.operator = operator;
        this.isQuantifierGroup = isQuantifierGroup;
    }

    static fromJson(json: any): MARCGroup {
        const fields = json.fields ? json.fields.map((field: any) => MARCField.fromJson(field)) : [];
        return new MARCGroup(
            json.id,
            fields,
            json.operator,
            json.isQuantifierGroup ?? false
        );
    }

    static fromJsonArray(jsonArray: any[]): MARCGroup[] {
        return jsonArray.map((groupJson: any) => MARCGroup.fromJson(groupJson));
    }
}

export class MARCField {
    id: string;
    fieldCode: string;
    fieldUserSelected: boolean;
    rules: MarcRule[];
    quantifierType?: MarcQuantifierType;
    quantifierValue?: number | null;

    constructor(
        id: string,
        fieldCode: string,
        fieldUserSelected = false,
        rules: MarcRule[] = [],
        quantifierType?: MarcQuantifierType,
        quantifierValue: number | null = null
    ) {
        this.id = id;
        this.fieldCode = fieldCode;
        this.fieldUserSelected = fieldUserSelected;
        this.rules = MarcRule.fromJsonArray(rules);
        this.quantifierType = quantifierType;
        this.quantifierValue = quantifierValue;
    }

    static fromJson(json: any): MARCField {
        return new MARCField(
            json.id,
            json.fieldCode,
            json.fieldUserSelected,
            json.rules,
            json.quantifierType,
            json.quantifierValue ?? null
        );
    }
}

export type MarcQuantifierType =
    | 'exists'
    | 'at-least-one'
    | 'greater-than'
    | 'less-than'
    | 'exactly'
    | 'all';


export class MarcRule {
    id: string;
    subfieldCode: string;
    subfieldUserSelected: boolean;
    comparison: 'equals' | 'not-equals';
    input: string;
    expanded: boolean = false;
    regex: boolean = false;
    matchCase: boolean = false;
    disabled = false

    constructor(
        id: string,
        subfieldCode: string,
        comparison: 'equals' | 'not-equals',
        input: string,
        subfieldUserSelected = false,
        expanded = false,
        regex = false,
        matchCase = false,
        disabled = false
    ) {
        this.id = id;
        this.subfieldCode = subfieldCode;
        this.comparison = comparison;
        this.input = input;
        this.subfieldUserSelected = subfieldUserSelected;
        this.expanded = expanded;
        this.regex = regex;
        this.matchCase = matchCase;
        this.disabled = disabled;
    }

    static fromJson(json: any): MarcRule {
        return new MarcRule(
            json.id,
            json.subfieldCode,
            json.comparison,
            json.input,
            json.subfieldUserSelected,
            json.expanded ?? false,
            json.regex ?? false,
            json.matchCase ?? false,
            json.disabled ?? false
        );
    }

    static fromJsonArray(jsonArray: any[]): MarcRule[] {
        return jsonArray.map((jsonItem: any) => MarcRule.fromJson(jsonItem));
    }
}
export class MarcAggregation {
    id: string;
    fieldCode: string;
    subfieldCode: string;
    userSelected: boolean;

    constructor(
        id: string,
        fieldCode: string,
        subfieldCode: string,
        userSelected: boolean
    ) {
        this.id = id;
        this.fieldCode = fieldCode;
        this.subfieldCode = subfieldCode;
        this.userSelected = userSelected;
    }

    static fromJson(json: any): MarcAggregation {
        return new MarcAggregation(
            json.id,
            json.fieldCode,
            json.subfieldCode,
            json.userSelected
        );
    }

    static fromJsonArray(jsonArray: any[]): MarcAggregation[] {
        return jsonArray.map((jsonItem: any) => MarcAggregation.fromJson(jsonItem));
    }
}

export interface BaseOption { code: string; label: string; }

export interface IndicatorOption {
    value: string;
    label: string;
}


