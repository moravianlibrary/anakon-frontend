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
