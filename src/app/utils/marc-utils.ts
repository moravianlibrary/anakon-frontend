export function determineFieldType(fieldCode: string): 'df' | 'cf' {
    const raw = (fieldCode ?? '').toString().trim();
    if (!raw) return 'df';

    const upper = raw.toUpperCase();
    if (upper === 'LDR' || upper === 'LEADER' || upper === 'BASE' || upper === 'FMT') return 'cf';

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

export function parseRange(subfieldCode?: string): { from: number, to: number } {
    if (!subfieldCode) return { from: NaN, to: NaN };
    const trimmed = subfieldCode.trim();
    if (trimmed.includes('-')) {
        const [fs, ts] = trimmed.split('-');
        const from = Number.parseInt(fs, 10);
        const toNum = (ts ?? '').trim() === '' ? from : Number.parseInt(ts!, 10);
        return { from, to: Number.isFinite(toNum) ? toNum : from };
    } else {
        const idx = Number.parseInt(trimmed, 10);
        return { from: idx, to: idx };
    }
}
