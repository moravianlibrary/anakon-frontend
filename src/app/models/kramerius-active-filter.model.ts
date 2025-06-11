export interface ActiveFilter {
    filterName: string;
    filterValue: string;
}

export type FieldMetadata = {
    type: string;
    multivalued: boolean;
    indexed: boolean;
    stored: boolean;
    docValues: boolean;
};