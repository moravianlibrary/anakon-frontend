export interface MARCRule {
    id: string;
    quantifier: string;
    field: string;
    comparison: string;
    input: string;
}

export interface MARCGroup {
    id: string;
    rules: MARCRule[];
    operator: 'AND' | 'OR';
}

