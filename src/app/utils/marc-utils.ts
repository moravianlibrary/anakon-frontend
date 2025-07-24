export function determineFieldType(code: string): 'df' | 'cf' {
    const numericCode = parseInt(code, 10);
    return numericCode < 10 ? 'cf' : 'df';
}
export function extractFieldCode(fullCode: string): string {
    const match = fullCode.match(/^(.{3})\.(.*)$/);
    return match ? match[0] : '';
}
