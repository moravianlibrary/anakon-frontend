export class KrameriusLibrary {
    id: string;
    logo: string;
    code: string
    name: string;
    clientUrl: string;
    url: string;
    sigla: string;
    version: string;
    web: string;
    aggregations: any;
    filtersLoaded: boolean;
    loadingAggs: boolean;
    pageCount: number;

    static fromJson(library: any): KrameriusLibrary {
        const item = new KrameriusLibrary();
        item.id = library['id'];
        item.logo = library['logo'];
        item.code = library['code'];
        item.name = library['name'];
        item.clientUrl = library['new_client_url'];
        item.url = library['url'];
        item.sigla = library['sigla'];
        item.version = library['version'];
        item.web = library['web'];
        item.filtersLoaded = false;
        // item.aggregations = {};
        // item.loading = false;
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