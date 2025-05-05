export class MARCData {
    dataType: 'cf' | 'df' | 'leader';
    code: string;
    ind1?: string;
    ind2?: string;
    subfields: MarcSubfield[];
    cfValue: string;

    static dfFromJson(key: string, json: any): MARCData {
        const item = new MARCData();
        item.code = key;
        item.ind1 = json.ind_1?.replace(/^_/, '') || undefined;
        item.ind2 = json.ind_2?.replace(/^_/, '') || undefined;
        item.subfields = MARCData.parseSubfields(json);
        item.dataType = 'df';

        return item;
    }

    static cfFromJson(key: string, json: any): MARCData {
        const item = new MARCData();
        item.code = key;
        item.cfValue = json;
        item.dataType = 'cf';
        return item;
    }

    static leaderFromJson(key: string, json: any): MARCData {
        const item = new MARCData();
        item.code = key;
        item.cfValue = json;
        item.dataType = 'leader';
        return item;
    }

    private static parseSubfields(json: any): MarcSubfield[] {
        const subfields: MarcSubfield[] = [];
        for (const [code, value] of Object.entries(json)) {
            if (!code.startsWith('ind')) {
                subfields.push({ code, value: value as string });
            }
        }
        return subfields.sort((a, b) => a.code.localeCompare(b.code));
    }

    static fromJsonArray(json: any): MARCData[] {
        const marcDataArray: MARCData[] = [];

        for (const [field, subfields] of Object.entries(json)) {
            if (field.startsWith('df_') && Array.isArray(subfields)) {
                for (const subfieldObj of subfields as any[]) {
                    const { key, value } = subfieldObj as { key: string, value: any };

                    const trimKey = field.split('_')[1];
                    const marcData = MARCData.dfFromJson(trimKey, subfieldObj);
                    marcDataArray.push(marcData);
                }

            }
            else {
                if (field.startsWith('leader')) {
                    const trimKey = field.split('_')[1];
                    const marcData = MARCData.leaderFromJson(trimKey, subfields);
                    marcDataArray.push(marcData);
                }
                if (field.startsWith('cf_')) {
                    const trimKey = field.split('_')[1];
                    const marcData = MARCData.cfFromJson(trimKey, subfields);
                    marcDataArray.push(marcData);
                }
            }
        }

        return marcDataArray.sort((a, b) => a.code?.localeCompare(b.code));
    }
}

export class MarcSubfield {
    code: string;
    value: string;
}