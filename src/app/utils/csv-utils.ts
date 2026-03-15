import { LocalStorage } from './local-storage.service';

export type CsvValue = string | number | boolean | null | undefined;

export interface CsvOptions {
    delimiter?: string;
    bom?: boolean;
    eol?: string;
}

export function csvCell(value: CsvValue, delimiter: string): string {
    const s = String(value ?? '');
    const mustQuote =
        s.includes('"') ||
        s.includes('\n') ||
        s.includes('\r') ||
        s.includes(delimiter);

    const escaped = s.replace(/"/g, '""');
    return mustQuote ? `"${escaped}"` : escaped;
}

export function buildCsv(lines: CsvValue[][], opts: CsvOptions = {}): string {
    const savedDelimiter = LocalStorage.getStringProperty('csv_delimiter', ',');
    const delimiter = opts.delimiter ?? savedDelimiter;

    const eol = opts.eol ?? '\n';
    const bom = opts.bom ?? true;

    const body = lines
        .map(row => row.map(v => csvCell(v, delimiter)).join(delimiter))
        .join(eol);

    return (bom ? '\uFEFF' : '') + body;
}

export function downloadCsv(filename: string, lines: CsvValue[][], opts: CsvOptions = {}): void {
    const csv = buildCsv(lines, opts);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
}
