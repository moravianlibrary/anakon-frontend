export function determineFieldType(code: string): 'df' | 'cf' {
    const numericCode = parseInt(code, 10);
    return numericCode < 10 ? 'cf' : 'df';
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
    const subfieldCode = fullCode.includes('.') ? fullCode.split('.')[1] : fullCode;
    return subfieldCode;
}
