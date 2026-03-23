export class User {
    id: string;
    login: string;
    email: string;
    name: string;
    accessRights: string[];
    lastModified: string;
    archived: boolean;
    password: string;
    marcQueriesCount: number;
    krameriusQueriesCount: number;
    marcHistoryCount: number;
    krameriusHistoryCount: number;

    static fromJson(json: any, password: string | null = null): User {
        const item = new User();
        item.id = json['id'];
        item.login = json['login'];
        item.email = json['email'];
        item.name = json['name'];
        item.accessRights = json['access_rights'];
        item.lastModified = json['last_modified'];
        item.archived = json['archived'];
        item.password = password || json['password'];
        item.marcQueriesCount = json['queries']?.['marc'] || 0;
        item.krameriusQueriesCount = json['queries']?.['kramerius'] || 0;
        item.marcHistoryCount = json['queries']?.['marc-history'] || 0;
        item.krameriusHistoryCount = json['queries']?.['kramerius-history'] || 0;

        return item;
    }

    static fromJsonArray(jsonArray: any[]): User[] {
        if (!jsonArray) {
            return [];
        }
        let array: User[] = [];
        for (const json of jsonArray) {
            array.push(User.fromJson(json));
        }
        return array;
    }
}