export interface Field {
    name: string;
    code: string;
    subfields: Subfield[];
}

export interface Subfield {
    name: string;
    code: string;
}