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

        console.log(match);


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
}

export interface MARCGroup {
    id: string;
    rules: MARCRule[];
    operator: 'AND' | 'OR' | undefined;
}

export interface MARCQuery {
    groups: MARCGroup[];
    operator: 'AND' | 'OR' | undefined;
    base: string;
    aggregation: MARCField | undefined;
}


