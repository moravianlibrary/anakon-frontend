import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';

type TextPart = { type: 'text' | 'link'; content: string };
type Pair = { label: string; parts: TextPart[] };

@Component({
  selector: 'app-csv-row-detail',
  templateUrl: './csv-row-detail.component.html',
  styleUrls: ['./csv-row-detail.component.scss']
})
export class CsvRowDetailComponent implements OnChanges {
  @Input() isVisible: boolean = false;
  @Input() headers: string[] = [];
  @Input() row: string[] | null = null;

  @Output() closed = new EventEmitter<void>();

  pairs: Pair[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['row'] || changes['headers']) {
      this.buildPairs();
    }
  }

  close(): void {
    this.closed.emit();
  }

  private buildPairs(): void {
    const row = this.row || [];
    const headers = this.headers || [];

    const pairs: Pair[] = [];

    const len = Math.max(headers.length, row.length);
    for (let i = 0; i < len; i++) {
      const label = (headers[i] ?? `col_${i + 1}`).toString();
      const value = (row[i] ?? '').toString();

      const parts = this.parseLinks(value);

      pairs.push({ label, parts });
    }

    this.pairs = pairs;
  }

  private parseLinks(value: string): TextPart[] {
    const s = (value ?? '').toString();
    if (!s) return [];

    const urlRegex = /(https?:\/\/[^\s<>"')\]]+)/gi;
    const parts: TextPart[] = [];
    let lastIndex = 0;
    let match;

    while ((match = urlRegex.exec(s)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: s.substring(lastIndex, match.index) });
      }
      parts.push({ type: 'link', content: match[0] });
      lastIndex = urlRegex.lastIndex;
    }

    if (lastIndex < s.length) {
      parts.push({ type: 'text', content: s.substring(lastIndex) });
    }

    return parts;
  }
}