export interface MARCRule {
    id: string;
    quantifier: string;
    field: MARCField;
    comparison: string;
    input: string;
}

export interface MARCField {
    code: string;
    fieldName: string;
    subfieldName: string;
}

export interface MARCGroup {
    id: string;
    rules: MARCRule[];
    operator: 'AND' | 'OR' | undefined;
}

export interface MARCQuery {
    groups: MARCGroup[];
    operator: 'AND' | 'OR' | undefined;
}
