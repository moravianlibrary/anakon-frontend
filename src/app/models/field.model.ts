export interface Field {
    name: string;
    designation: string;
    subfields: Subfield[];
}

export interface Subfield {
    name: string;
    code: string;
}