export class MARCRule {
    id: string;
    quantifier: string;
    field: MARCField;
    comparison: string;
    input: string;
    _indexFrom: number;
    _indexTo: number;

    constructor(
        id: string,
        quantifier: string,
        field: MARCField,
        comparison: string,
        input: string,
        indexFrom: number,
        indexTo: number
    ) {
        this.id = id;
        this.quantifier = quantifier;
        this.field = field;
        this.comparison = comparison;
        this.input = input;
        this._indexFrom = indexFrom;
        this._indexTo = indexTo;
    }

    get indexFrom(): string {
        return this._indexFrom.toString();
    }

    set indexFrom(value: string) {
        this._indexFrom = Number(value);
    }

    get indexTo(): string {
        return this._indexTo.toString();
    }

    set indexTo(value: string) {
        this._indexTo = Number(value);
    }

    static fromJson(json: any): MARCRule {
        const field = new MARCField(json.field.fullCode);
        return new MARCRule(
            json.id,
            json.quantifier,
            field,
            json.comparison,
            json.input,
            json._indexFrom,
            json._indexTo
        );
    }
}

export class MARCField {
    fullCode: string;
    fieldCode: string;
    subfieldCode: string;
    type: string;

    constructor(fullCode: string) {
        this.fullCode = fullCode;
        const regex = /[^_.]+/g;
        const match = fullCode.match(regex);

        if (match) {
            this.type = match[0];
            this.fieldCode = match[1];
            this.subfieldCode = match[2] || '';
        } else {
            this.type = '';
            this.fieldCode = '';
            this.subfieldCode = '';
        }
    }

    static fromJson(json: any): MARCField {
        return new MARCField(json.fullCode);
    }
}

export class MARCGroup {
    id: string;
    rules: MARCRule[];
    operator: 'AND' | 'OR' | undefined;

    constructor(id: string, rules: MARCRule[], operator: 'AND' | 'OR' | undefined) {
        this.id = id;
        this.rules = rules;
        this.operator = operator;
    }

    static fromJson(json: any): MARCGroup {
        const rules = json.rules.map((rule: any) => MARCRule.fromJson(rule));
        return new MARCGroup(json.id, rules, json.operator);
    }

    static fromJsonArray(jsonArray: any[]): MARCGroup[] {
        return jsonArray.map((groupJson: any) => MARCGroup.fromJson(groupJson));
    }
}

export class MARCQuery {
    id: string;
    created: string;
    lastModified: string;
    label: string;
    groups: MARCGroup[];
    operator: 'AND' | 'OR' | undefined;
    base: string;
    aggregation: MARCField | undefined;
    saved: boolean;

    constructor(
        id: string,
        created: string,
        lastModified: string,
        label: string,
        groups: MARCGroup[],
        operator: 'AND' | 'OR' | undefined,
        base: string,
        aggregation: MARCField | undefined,
        saved: boolean
    ) {
        this.id = id;
        this.created = created;
        this.lastModified = lastModified;
        this.label = label;
        this.groups = groups;
        this.operator = operator;
        this.base = base;
        this.aggregation = aggregation;
        this.saved = saved;
    }

    static fromJson(json: any): MARCQuery {
        const parsedQuery = JSON.parse(json.query); // Převod serializovaného dotazu zpět na objekt
        const groups = MARCGroup.fromJsonArray(parsedQuery.query.groups);
        const aggregation = parsedQuery.query.aggregation ? MARCField.fromJson(parsedQuery.query.aggregation) : undefined;
        return new MARCQuery(
            json.id,
            json.created,
            json.last_modified,
            json.label,
            groups,
            parsedQuery.query.operator,
            parsedQuery.query.base,
            aggregation,
            true
        );
    }

    static fromJsonArray(jsonArray: any[]): MARCQuery[] {
        return jsonArray.map((jsonItem: any) => MARCQuery.fromJson(jsonItem));
    }
}
