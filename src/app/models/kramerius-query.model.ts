import { determineFieldType } from "../utils/marc-utils";

export class KrameriusQuery {
    id: string;
    created: string;
    lastModified: string;
    label: string;
    groups: KrameriusGroup[];
    operator: 'AND' | 'OR' | undefined;
    libraries: string[];
    tableFields: string[];
    modifiedAfterSearch: boolean;

    constructor(
        id: string,
        created: string,
        lastModified: string,
        label: string,
        groups: KrameriusGroup[],
        operator: 'AND' | 'OR' | undefined,
        libraries: string[],
        tableFields: string[],
        modifiedAfterSearch: boolean = false
    ) {
        this.id = id;
        this.created = created;
        this.lastModified = lastModified;
        this.label = label;
        this.groups = groups;
        this.operator = operator;
        this.libraries = libraries;
        this.tableFields = tableFields;
        this.modifiedAfterSearch = modifiedAfterSearch;
    }

    static fromJson(json: any): KrameriusQuery {
        const parsedQuery = JSON.parse(json?.query);
        const groups = parsedQuery?.query?.groups ? parsedQuery?.query?.groups : [];
        const tableFields = parsedQuery?.query?.tableFields;
        const libraries = parsedQuery.query.libraries ? parsedQuery.query.libraries : [];
        return new KrameriusQuery(
            json.id,
            json.created,
            json.last_modified,
            json.label,
            groups,
            parsedQuery.query.operator,
            libraries,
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

export class KrameriusRule {
    id: string;
    quantifier: string;
    key: string;
    values: string[];
    userSelected: boolean;
    input: string;

    constructor(
        id: string,
        quantifier: string,
        key: string,
        values: string[],
        input: string,
        userSelected = false
    ) {
        this.id = id;
        this.quantifier = quantifier;
        this.key = key;
        this.values = values;
        this.input = input;
        this.userSelected = userSelected;
    }

    static fromJson(json: any): KrameriusRule {
        return new KrameriusRule(
            json.id,
            json.quantifier,
            json.key,
            json.values,
            json.input,
            json.userSelected
        );
    }
}





