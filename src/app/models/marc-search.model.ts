import { determineFieldType } from "../utils/marc-utils";

export class MARCSearchField {
    code: string;
    name: string;
    type: 'df' | 'cf';
    subfields: MARCSearchSubfield[];

    constructor(code: string, name: string, subfields: MARCSearchSubfield[]) {
        this.code = code;
        this.name = name;
        this.type = determineFieldType(code);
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

export class FilteredResult {
    index: string;
    [key: string]: string;
}

export class MARCProcessedData {
    [fieldCode: string]: Array<{
        [subfieldCode: string]: string;
    }>;
}