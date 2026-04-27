export interface ScopedSection {
    id: string;
    label: string;
    items: string[];
}

export interface ScopedGroupConfig {
    key: string;
    label: string;
    scoped?: {
        sections: ScopedSection[];
        optionsCount: number;
    };
}

export interface ReadOnlyRightsSectionView {
    id: string;
    label: string;
    items: string[];
    selectedCount: number;
    totalCount: number;
    allSelected: boolean;
    indeterminate: boolean;
}

export interface ReadOnlyRightsGroupView {
    key: string;
    sections?: ReadOnlyRightsSectionView[];
}

