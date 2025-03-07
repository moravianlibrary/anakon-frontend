export class MARCQuery {
    id: string;
    created: string;
    lastModified: string;
    label: string;
    groups: MARCGroup[];
    operator: 'AND' | 'OR' | undefined;
    base: string;
    library: string;
    aggregations: MARCField[];
    tableFields: string[];
    modifiedAfterSearch: boolean;

    constructor(
        id: string,
        created: string,
        lastModified: string,
        label: string,
        groups: MARCGroup[],
        operator: 'AND' | 'OR' | undefined,
        base: string,
        library: string,
        aggregations: MARCField[],
        tableFields: string[],
        modifiedAfterSearch: boolean = false
    ) {
        this.id = id;
        this.created = created;
        this.lastModified = lastModified;
        this.label = label;
        this.groups = groups;
        this.operator = operator;
        this.base = base;
        this.library = library;
        this.aggregations = aggregations;
        this.tableFields = tableFields;
        this.modifiedAfterSearch = modifiedAfterSearch;
    }

    static fromJson(json: any): MARCQuery {
        const parsedQuery = JSON.parse(json?.query);
        const groups = MARCGroup.fromJsonArray(parsedQuery?.query?.groups);
        const aggregations = parsedQuery?.query?.aggregations
            ? parsedQuery.query.aggregations.map((aggregation: any) => MARCField.fromJson(aggregation))
            : [];
        const tableFields = parsedQuery?.query?.tableFields;
        const library = parsedQuery.query.operator ? parsedQuery.query.operator : "MZK";
        return new MARCQuery(
            json.id,
            json.created,
            json.last_modified,
            json.label,
            groups,
            parsedQuery.query.operator,
            parsedQuery.query.base,
            library,
            aggregations,
            tableFields
        );
    }

    static fromJsonArray(jsonArray: any[]): MARCQuery[] {
        return jsonArray.map((jsonItem: any) => MARCQuery.fromJson(jsonItem));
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
        const field = MARCField.fromJson(json.field);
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
    id: string;
    fullCode: string;
    fieldCode: string;
    subfieldCode: string;
    type: 'cf' | 'df' | undefined;
    fieldUserSelected: boolean;
    subfieldUserSelected: boolean;

    constructor(id: string, fullCode: string, fieldUserSelected = false, subfielUserSelected = false) {
        this.id = id;
        this.fullCode = fullCode;
        const regex = /[^_.]+/g;
        const match = fullCode.match(regex);

        if (match) {
            const typeCandidate = match[0];
            if (typeCandidate === 'cf' || typeCandidate === 'df') {
                this.type = typeCandidate;
            } else {
                this.type = undefined;
            }
            this.fieldCode = match[1] || '';
            this.subfieldCode = match[2] || '';
        } else {
            this.type = undefined;
            this.fieldCode = '';
            this.subfieldCode = '';
        }

        this.fieldUserSelected = fieldUserSelected;
        this.subfieldUserSelected = subfielUserSelected;
    }

    static fromJson(json: any): MARCField {
        return new MARCField(json.id, json.fullCode);
    }
}





