export class MARCQuery {
    id: string;
    created: string;
    lastModified: string;
    label: string;
    groups: MARCGroup[];
    operator: 'AND' | 'OR' | undefined;
    base: string;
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
        base: string,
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
        this.base = base;
        this.library = library;
        this.aggregation1 = aggregation1;
        this.aggregation2 = aggregation2;
        this.aggregation3 = aggregation3;
        this.tableFields = tableFields;
        this.modifiedAfterSearch = modifiedAfterSearch;
    }

    static fromJson(json: any): MARCQuery {
        const parsedQuery = JSON.parse(json?.query);
        const groups = parsedQuery?.query?.groups ? parsedQuery.query.groups.map((g: any) => MARCGroup.fromJson(g)) : [];
        const aggregation1 = MarcAggregation.fromJson(parsedQuery.query?.aggregation1 || {});
        const aggregation2 = MarcAggregation.fromJson(parsedQuery.query?.aggregation2 || {});
        const aggregation3 = MarcAggregation.fromJson(parsedQuery.query?.aggregation3 || {});

        const tableFields = parsedQuery?.query?.tableFields || [];
        const library = parsedQuery?.query?.library || "MZK";

        return new MARCQuery(
            json.id,
            json.created,
            json.last_modified,
            json.label,
            groups,
            parsedQuery.query.operator,
            parsedQuery.query.base,
            library,
            aggregation1,
            aggregation2,
            aggregation3,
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
        const fields = json.fields ? json.fields.map((field: any) => MARCField.fromJson(field)) : [];
        return new MARCGroup(json.id, fields, json.operator);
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

    constructor(
        id: string,
        fieldCode: string,
        fieldUserSelected = false,
        rules: MarcRule[] = []
    ) {
        this.id = id;
        this.fieldCode = fieldCode;
        this.fieldUserSelected = fieldUserSelected;
        this.rules = MarcRule.fromJsonArray(rules);
    }

    static fromJson(json: any): MARCField {
        return new MARCField(
            json.id,
            json.fieldCode,
            json.fieldUserSelected,
            json.rules
        );
    }
}

export class MarcRule {
    id: string;
    subfieldCode: string;
    subfieldUserSelected: boolean;
    comparison: 'equals' | 'not-equals';
    input: string;
    expanded: boolean = false;

    constructor(
        id: string,
        subfieldCode: string,
        comparison: 'equals' | 'not-equals',
        input: string,
        subfieldUserSelected = false,
        expanded = false
    ) {
        this.id = id;
        this.subfieldCode = subfieldCode;
        this.comparison = comparison;
        this.input = input;
        this.subfieldUserSelected = subfieldUserSelected;
        this.expanded = expanded;
    }

    static fromJson(json: any): MarcRule {
        return new MarcRule(
            json.id,
            json.subfieldCode,
            json.comparison,
            json.input,
            json.subfieldUserSelected,
            json.expanded ?? false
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
