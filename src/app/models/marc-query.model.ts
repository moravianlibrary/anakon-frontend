import { determineFieldType } from "../utils/marc-utils";

export class MARCQuery {
    id: string;
    created: string;
    lastModified: string;
    label: string;
    groups: MARCGroup[];
    operator: 'AND' | 'OR' | undefined;
    base: string;
    library: string;
    aggregations: MarcRule[];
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
        aggregations: MarcRule[],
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
            ? parsedQuery.query.aggregations.map((aggregation: any) => MarcRule.fromJson(aggregation))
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
    fields: MARCField[];
    operator: 'AND' | 'OR' | undefined;

    constructor(id: string, fields: MARCField[], operator: 'AND' | 'OR' | undefined) {
        this.id = id;
        this.fields = fields;
        this.operator = operator;
    }

    static fromJson(json: any): MARCGroup {
        const rules = json.rules.map((rule: any) => MARCField.fromJson(rule));
        return new MARCGroup(json.id, rules, json.operator);
    }

    static fromJsonArray(jsonArray: any[]): MARCGroup[] {
        return jsonArray.map((groupJson: any) => MARCGroup.fromJson(groupJson));
    }
}

export class MARCField {
    id: string;
    quantifier: string;
    type: 'cf' | 'df' | undefined;
    fieldCode: string;
    fieldUserSelected: boolean;
    rules: MarcRule[];

    constructor(
        id: string,
        quantifier: string,
        fieldCode: string,
        fieldUserSelected = false,
        rules: MarcRule[] = []
    ) {
        this.id = id;
        this.quantifier = quantifier;
        this.fieldCode = fieldCode;
        this.type = determineFieldType(fieldCode);
        this.fieldUserSelected = fieldUserSelected;
        this.rules = MarcRule.fromJsonArray(rules);
    }

    static fromJson(json: any): MARCField {
        return new MARCField(
            json.id,
            json.quantifier,
            json.fieldCode,
            json.fieldUserSelected,
            json.rules
        );
    }
}

export class MarcRule {
    id: string;
    fullCode: string;
    subfieldCode: string;
    subfieldUserSelected: boolean;
    _indexFrom: number;
    _indexTo: number;
    comparison: string;
    input: string;

    constructor(
        id: string,
        fullCode: string,
        subfieldCode: string,
        indexFrom: number,
        indexTo: number,
        comparison: string,
        input: string,
        subfielUserSelected = false) {
        this.id = id;
        this.fullCode = fullCode;
        this.subfieldCode = subfieldCode;
        this._indexFrom = indexFrom;
        this._indexTo = indexTo;
        this.comparison = comparison;
        this.input = input;
        this.subfieldUserSelected = subfielUserSelected;
    }

    static fromJson(json: any): MarcRule {
        return new MarcRule(
            json.id,
            json.fullCode,
            json.indexFrom,
            json.indexTo,
            json.comparison,
            json.input,
            json.subfielduserSelected);
    }

    static fromJsonArray(jsonArray: any[]): MarcRule[] {
        return jsonArray.map((jsonItem: any) => MarcRule.fromJson(jsonItem));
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
}





