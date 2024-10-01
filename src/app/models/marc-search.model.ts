export interface MARCSearchField {
    code: string;
    name: string;
    subfields?: MARCSearchSubfield[];

}

export class MARCSearchControlField implements MARCSearchField {
    code: string;
    name: string;

    constructor(code: string, name: string) {
        this.code = code;
        this.name = name;
    }
}

export class MARCSearchDataField implements MARCSearchField {
    code: string;
    name: string;
    subfields: MARCSearchSubfield[];

    constructor(code: string, name: string, subfields: MARCSearchSubfield[]) {
        this.code = code;
        this.name = name;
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