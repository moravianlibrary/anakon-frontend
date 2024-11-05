export interface MARCSearchField {
    code: string;
    name: string;
    subfields?: MARCSearchSubfield[];
    type: 'df' | 'cf';

}

export class MARCSearchControlField implements MARCSearchField {
    code: string;
    name: string;
    type: 'df' | 'cf';

    constructor(code: string, name: string) {
        this.code = code;
        this.name = name;
        this.type = 'cf';
    }
}

export class MARCSearchDataField implements MARCSearchField {
    code: string;
    name: string;
    type: 'df' | 'cf';
    subfields: MARCSearchSubfield[];

    constructor(code: string, name: string, subfields: MARCSearchSubfield[]) {
        this.code = code;
        this.name = name;
        this.type = 'df';
        this.subfields = subfields;
    }
}

export class MARCSearchSubfield {
    code: string;
    name: string;

    constructor(code: string, name: string) {
        this.code = code;
        this.name = name;
    }
}