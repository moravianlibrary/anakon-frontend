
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
        modifiedAfterSearch: boolean = false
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
    }

    static fromJson(json: any): KrameriusQuery {
        const parsedQuery = JSON.parse(json?.query);
        const groups = parsedQuery?.query?.groups ? parsedQuery?.query?.groups : [];
        const tableFields = parsedQuery?.query?.tableFields;
        const librariesCodes = parsedQuery.query.librariesCodes ? parsedQuery.query.librariesCodes : [];
        return new KrameriusQuery(
            json.id,
            json.created,
            json.last_modified,
            json.label,
            groups,
            parsedQuery.query.operator,
            json.libraryCode,
            json.rows,
            librariesCodes,
            json.columns,
            tableFields
        );
    }

    static fromJsonArray(jsonArray: any[]): KrameriusQuery[] {
        return jsonArray.map((jsonItem: any) => KrameriusQuery.fromJson(jsonItem));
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
        const rules = json.rules ? json.rules.map((rule: any) => KrameriusRule.fromJson(rule)) : [];
        return new KrameriusGroup(json.id, rules, json.operator);
    }

    static fromJsonArray(jsonArray: any[]): KrameriusGroup[] {
        return jsonArray.map((groupJson: any) => KrameriusGroup.fromJson(groupJson));
    }
}

export type KrameriusValueType = 'string' | 'number' | 'boolean' | 'date' | 'range:number' | 'range:date' | 'string[]';


export class KrameriusRule {
    id: string;
    key: string;
    valueType: KrameriusValueType;
    value: any;
    input: string;
    userSelected: boolean;

    constructor(
        id: string,
        key: string,
        valueType: KrameriusValueType,
        value: any,
        input: string,
        userSelected: boolean = false
    ) {
        this.id = id;
        this.key = key;
        this.valueType = valueType;
        this.value = value;
        this.input = input;
        this.userSelected = userSelected;
    }

    static fromJson(json: any): KrameriusRule {
        return new KrameriusRule(
            json.id,
            json.key,
            json.valueType,
            json.value,
            json.input,
            json.userSelected
        );
    }
}






