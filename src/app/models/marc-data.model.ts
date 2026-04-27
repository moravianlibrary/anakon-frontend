export class MARCResultField {
    dataType: 'cf' | 'df' | 'leader';
    code: string;
    ind1?: string;
    ind2?: string;
    subfields: MARCResultSubfield[];
    cfValue: string;

    static dfFromJson(fieldCode: string, subfieldJson: any): MARCResultField {
        const item = new MARCResultField();
        item.code = fieldCode;
        item.ind1 = subfieldJson.ind_1?.replace(/^_/, '') || undefined;
        item.ind2 = subfieldJson.ind_2?.replace(/^_/, '') || undefined;
        item.subfields = MARCResultField.parseSubfields(subfieldJson);
        item.dataType = 'df';
        return item;
    }

    static cfFromJson(key: string, json: any): MARCResultField {
        const item = new MARCResultField();
        item.code = key;
        item.cfValue = json;
        item.dataType = 'cf';
        return item;
    }

    static leaderFromJson(key: string, json: any): MARCResultField {
        const item = new MARCResultField();
        item.code = key;
        item.cfValue = json;
        item.dataType = 'leader';
        return item;
    }

    private static parseSubfields(subfieldJson: any): MARCResultSubfield[] {
        const subfields: MARCResultSubfield[] = [];

        const preferred: Record<string, string | string[]> = {};

        for (const [code, value] of Object.entries(subfieldJson)) {
            if (code.startsWith('ind')) continue;

            const isFull = code.endsWith('_full');
            const baseCode = (isFull ? code.slice(0, -5) : code).toLowerCase();

            const finalValue = Array.isArray(value) ? value : String(value ?? '');

            if (preferred[baseCode] === undefined || isFull) {
                preferred[baseCode] = finalValue;
            }
        }
        for (const [code, value] of Object.entries(preferred)) {
            subfields.push({ code, value });
        }

        return subfields.sort((a, b) => {
            const aCode = a.code;
            const bCode = b.code;

            const aIsLetter = /^[a-zA-Z]+$/.test(aCode);
            const bIsLetter = /^[a-zA-Z]+$/.test(bCode);
            const aIsDigit = /^\d+$/.test(aCode);
            const bIsDigit = /^\d+$/.test(bCode);

            if (aIsLetter && bIsLetter) {
                return aCode.localeCompare(bCode);
            }

            if (aIsLetter && !bIsLetter) return -1;
            if (!aIsLetter && bIsLetter) return 1;

            if (aIsDigit && bIsDigit) {
                const aNum = parseInt(aCode, 10);
                const bNum = parseInt(bCode, 10);
                return bNum - aNum; // větší číslo dřív
            }

            return aCode.localeCompare(bCode);
        });
    }

    static fromJsonArray(json: any): MARCResultField[] {
        const MARCResultFields: MARCResultField[] = [];

        for (const [field, value] of Object.entries(json)) {
            if (field.startsWith('df_') && Array.isArray(value)) {
                for (const subfield of value as any[]) {
                    const fieldCode = field.split('_')[1];
                    const resultField = MARCResultField.dfFromJson(fieldCode, subfield);
                    MARCResultFields.push(resultField);
                }

            }
            else {
                if (field.startsWith('leader')) {
                    const trimKey = field.split('_')[1];
                    const marcData = MARCResultField.leaderFromJson(trimKey, value);
                    MARCResultFields.push(marcData);
                }
                if (field.startsWith('cf_')) {
                    const trimKey = field.split('_')[1];
                    const marcData = MARCResultField.cfFromJson(trimKey, value);
                    MARCResultFields.push(marcData);
                }
            }
        }

        return MARCResultFields.sort((a, b) => a.code?.localeCompare(b.code));
    }
}

export class MARCResultSubfield {
    code: string;
    value: string | string[];
}

export class MarcResult {
    fields: MARCResultField[];
}

export class FilteredResult {
    index: string;
    [key: string]: string;
}