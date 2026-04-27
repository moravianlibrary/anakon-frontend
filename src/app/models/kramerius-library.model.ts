export class KrameriusLibrary {
    id: string;
    logo: string;
    code: string
    name: string;
    nameEn: string;
    clientUrl: string;
    url: string;
    sigla: string;
    version: string;
    web: string;
    aggregations: any;
    filtersLoaded: boolean;
    loadingAggs: boolean;
    pageCount: number;
    aggError?: boolean;

    static fromJson(library: any): KrameriusLibrary {
        const item = new KrameriusLibrary();
        item.id = library['id'];
        item.logo = library['logo'];
        item.code = library['code'];
        item.name = library['name'];
        item.nameEn = library['name_en'];
        item.clientUrl = library['new_client_url'];
        item.url = library['url'];
        item.sigla = library['sigla'];
        item.version = library['version'];
        item.web = library['web'];
        item.filtersLoaded = false;
        return item;
    }

    static fromJsonArray(json: any): KrameriusLibrary[] {
        const libraries: KrameriusLibrary[] = [];

        for (const library of json) {
            libraries.push(KrameriusLibrary.fromJson(library));
        }
        return libraries;
    }
}