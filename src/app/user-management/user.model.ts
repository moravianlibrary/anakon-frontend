export class User {
    id: string;
    login: string;
    email: string;
    name: string;
    institution: string;
    accessRights: string[];
    lastModified: string;
    archived: boolean;
    password: string;

    static fromJson(json: any, password: string | null = null): User {
        const item = new User();
        item.id = json['id'];
        item.login = json['login'];
        item.email = json['email'];
        item.name = json['name'];
        item.institution = json['institution'];
        item.accessRights = json['access_rights'];
        item.lastModified = json['last_modified'];
        item.archived = json['archived'];
        item.password = password || json['password'];
        console.log(item);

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