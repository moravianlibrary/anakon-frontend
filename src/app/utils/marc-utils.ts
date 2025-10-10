export function determineFieldType(code: string): 'df' | 'cf' {
    const raw = (code ?? '').toString().trim();
    if (!raw) return 'df';

    const upper = raw.toUpperCase();
    if (upper === 'LDR' || upper === 'LEADER') return 'cf';

    if (/^\d+$/.test(raw)) {
        const n = Number(raw);
        return n < 10 ? 'cf' : 'df';
    }

    return 'df';
}

export function extractFieldCode(fullCode: string): string {
    let fieldCode = fullCode;
    if (fullCode.startsWith('df_') || fullCode.startsWith('cf_')) {
        fieldCode = fullCode.slice(3);
    }
    fieldCode = fieldCode.includes('.') ? fieldCode.split('.')[0] : fieldCode;
    return fieldCode;
}

export function extractSubfieldCode(fullCode: string): string {
    const subfieldCode = fullCode.includes('.') ? fullCode.split('.')[1] : '';
    return subfieldCode;
}
