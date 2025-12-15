
export interface StructuredDropdownGroup {
    groupTitle?: string;
    groupCode?: string;
    iconLeft?: string;
    groupItems: StructuredDropdownItem[];
    translate?: boolean;
}

export interface StructuredDropdownItem {
    title?: string;
    code?: string;
    iconLeft?: string;
    translate?: boolean;
}
