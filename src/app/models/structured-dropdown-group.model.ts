export interface StructuredDropdownItem {
    groupItemTitle: string;
    groupItemCode?: string;
    iconLeft?: string;
}

export interface StructuredDropdownGroup {
    groupTitle?: string;
    groupCode?: string;
    iconLeft?: string;
    groupItems: StructuredDropdownItem[];
}
