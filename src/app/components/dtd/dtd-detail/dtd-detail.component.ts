// dtd-detail.component.ts

import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { Dtd, DtdDefinition, DtdService } from '../../../services/dtd.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-dtd-detail',
  templateUrl: './dtd-detail.component.html',
  styleUrl: './dtd-detail.component.scss'
})
export class DtdDetailComponent implements OnInit, OnDestroy {
  id = this.route.snapshot.paramMap.get('id')!;

  dtd?: Dtd;
  log?: string;

  // definice & výstup
  def?: DtdDefinition;
  outputFile?: string;            // např. "file.csv"
  outputMime?: string | null;     // z HEAD nebo z definice
  outputExists = false;

  // zobrazení výsledku
  viewing = false;
  loadingResult = false;
  resultKind: 'csv' | 'json' | 'text' | 'unsupported' | null = null;

  csvRows: string[][] = [];
  jsonHtml?: SafeHtml;
  textContent?: string;

  private sub = new Subscription();

  constructor(
    private dtdService: DtdService,
    private route: ActivatedRoute,
    private router: Router,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    // načti detail
    this.sub.add(
      this.dtdService.getDtd(this.id).subscribe(d => {
        this.dtd = d;
        // jakmile máme typ, natáhni definici
        this.sub.add(
          this.dtdService.getDefinitionByType(d.type).subscribe(def => {
            this.def = def;
            this.outputFile = def?.outputs?.[0]?.file;
            this.outputMime = def?.outputs?.[0]?.mime_type || def?.outputs?.[0]?.mile_type || null;
            if (this.outputFile) {
              // HEAD – zjistit, zda výstup existuje
              this.sub.add(
                this.dtdService.headOutputFile(this.id, this.outputFile).subscribe({
                  next: res => {
                    this.outputExists = (res.status === 200);
                    // když server pošle Content-Type, použijeme ten
                    const ct = res.headers.get('Content-Type');
                    if (ct) this.outputMime = ct;
                  },
                  error: () => this.outputExists = false
                })
              );
            }
          })
        );
      })
    );

    // načti log (může chybět)
    this.sub.add(
      this.dtdService.getDtdLog(this.id)
        .subscribe({
          next: txt => this.log = txt,
          error: () => this.log = undefined
        })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  onBackToTable(): void {
    this.router.navigate(['/dtd/list']);
  }

  download(): void {
    if (!this.outputFile) return;
    // stažení souboru přímo v novém okně
    window.open(`${(this.dtdService as any).base}/dtds/${this.id}/output/${encodeURIComponent(this.outputFile)}`, '_blank');
  }

  viewResult(): void {
    if (!this.outputFile) return;
    this.viewing = true;
    this.loadingResult = true;

    this.dtdService.getOutputFileText(this.id, this.outputFile).subscribe({
      next: res => {
        const body = res.body ?? '';
        const ct = (res.headers.get('Content-Type') || this.outputMime || '').toLowerCase();

        if (ct.includes('application/json') || ct.includes('+json') || this.outputFile!.toLowerCase().endsWith('.json')) {
          this.resultKind = 'json';
          this.jsonHtml = this.formatJsonHtml(body);
        } else if (ct.includes('text/csv') || this.outputFile!.toLowerCase().endsWith('.csv')) {
          this.resultKind = 'csv';
          this.csvRows = this.parseCsv(body);
        } else if (ct.startsWith('text/')) {
          this.resultKind = 'text';
          this.textContent = body;
        } else {
          // nemáme textový formát → nenáhled
          this.resultKind = 'unsupported';
        }

        this.loadingResult = false;
      },
      error: () => {
        this.loadingResult = false;
        this.resultKind = 'unsupported';
      }
    });
  }

  // ————— pomocné —————

  /** Vykreslení vstupních parametrů: vrátí dvojice [label, hodnotaString] */
  get inputPairs(): Array<{ label: string, value: string }> {
    const data = this.dtd?.input_data || {};
    const entries = Object.entries(data) as [string, any][];
    return entries.map(([k, v]) => ({
      label: k,
      value: this.valueToString(v)
    }));
  }

  private valueToString(v: any): string {
    if (v === null || v === undefined) return '';
    if (typeof v === 'boolean') return v ? 'ano' : 'ne';
    if (Array.isArray(v)) return v.join(', ');
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  }

  private formatJsonHtml(raw: string): SafeHtml {
    let formatted = '';
    try {
      const obj = JSON.parse(raw);
      let pretty = JSON.stringify(obj, null, 2);

      // highlight.js (pokud je k dispozici)
      const w: any = window as any;
      if (w.hljs?.highlight) {
        const html = w.hljs.highlight(pretty, { language: 'json' }).value;
        formatted = `<pre><code class="hljs">${html}</code></pre>`;
      } else {
        // fallback bez hljs
        formatted = `<pre><code>${this.escapeHtml(pretty)}</code></pre>`;
      }
    } catch {
      // není validní JSON → zobraz jako prostý text
      formatted = `<pre><code>${this.escapeHtml(raw)}</code></pre>`;
    }

    return this.sanitizer.bypassSecurityTrustHtml(formatted);
  }

  private escapeHtml(s: string): string {
    return s.replace(/[&<>"']/g, ch =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[ch]
    );
  }

  /** Jednoduchý CSV parser (podpora uvozovek) → pole řádků, každý řádek je pole buněk */
  private parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let inQuotes = false;

    const pushCell = () => { row.push(cell); cell = ''; };
    const pushRow = () => { rows.push(row); row = []; };

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          const peek = text[i + 1];
          if (peek === '"') { cell += '"'; i++; }  // escapované "
          else { inQuotes = false; }
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === ',') pushCell();
        else if (ch === '\n') { pushCell(); pushRow(); }
        else if (ch === '\r') { /* ignore */ }
        else cell += ch;
      }
    }
    // konec
    pushCell();
    if (row.length > 1 || row[0] !== '') pushRow();

    return rows;
  }
}
