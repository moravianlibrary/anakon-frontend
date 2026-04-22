import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, forkJoin, of } from 'rxjs';
import { Dtd, DtdDefinition, DtdService } from '../../../services/dtd.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { catchError, map as rxMap } from 'rxjs/operators'

@Component({
  selector: 'app-dtd-detail',
  templateUrl: './dtd-detail.component.html',
  styleUrl: './dtd-detail.component.scss'
})
export class DtdDetailComponent implements OnInit, OnDestroy {
  id = this.route.snapshot.paramMap.get('id')!;

  dtd?: Dtd;
  log?: string;

  hasLogButton = false;
  logExists = false;

  def?: DtdDefinition;
  outputFile?: string;
  outputMime?: string | null;
  outputExists = false;

  outputs: Array<{
    file: string;
    mime?: string | null;
    exists: boolean;
    checking: boolean;
    kind?: OutputKind;
  }> = [];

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
    // 1) Načti DTD (kvůli statusu a typu)
    this.sub.add(
      this.dtdService.getDtd(this.id).subscribe(d => {
        this.dtd = d;

        // Rozhodni, zda ukázat Log sekci
        const st = (d.status || '').toLowerCase();
        this.hasLogButton = [
          'running', 'processing', 'in_progress',
          'finished', 'done', 'completed', 'success',
          'failed', 'error'
        ].includes(st);

        this.sub.add(
          this.dtdService.getDefinitionByType(d.type).subscribe(def => {
            this.def = def;

            const defs = def?.outputs ?? [];
            this.outputs = defs.map(o => ({
              file: o.file,
              mime: o.mime_type || o.mile_type || null,
              exists: false,
              checking: true
            }));

            const headCalls = this.outputs.map(o =>
              this.dtdService.headOutputFile(this.id, o.file).pipe(
                rxMap(res => ({
                  file: o.file,
                  exists: res.status === 200,
                  mime: res.headers.get('Content-Type') || o.mime || null
                })),
                catchError(() => of({ file: o.file, exists: false, mime: o.mime || null }))
              )
            );

            if (headCalls.length > 0) {
              this.sub.add(
                forkJoin(headCalls).subscribe(results => {
                  results.forEach(r => {
                    const item = this.outputs.find(x => x.file === r.file);
                    if (item) {
                      item.exists = r.exists;
                      item.mime = r.mime;
                      item.checking = false;
                    }
                  });
                })
              );
            } else {
              this.outputs = [];
            }

            this.outputFile = def?.outputs?.[0]?.file;
            this.outputMime = def?.outputs?.[0]?.mime_type || def?.outputs?.[0]?.mile_type || null;
            if (this.outputFile) {
              this.sub.add(
                this.dtdService.headOutputFile(this.id, this.outputFile).subscribe({
                  next: res => {
                    this.outputExists = (res.status === 200);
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

    this.sub.add(
      this.dtdService.getDtdLog(this.id)
        .subscribe({
          next: txt => {
            this.log = txt;
            const st = (this.dtd?.status || '').toLowerCase();
            this.logExists = !!(txt && txt.length) ||
              st === 'running' || st === 'processing' || st === 'in_progress';
          },
          error: () => {
            this.log = undefined;
            const st = (this.dtd?.status || '').toLowerCase();
            this.logExists = st === 'running' || st === 'processing' || st === 'in_progress';
          }
        })
    );
  }


  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  openLog() {
    this.router.navigate(
      ['/dtd', 'list', 'output', this.id],
      { queryParams: { file: '__LOG__' } }
    );
  }


  getFriendlyType(mimeOrFile?: string | null): string {
    if (mimeOrFile === '__LOG__') return 'Log';
    const mime = (mimeOrFile || '').toLowerCase();
    if (mime.includes('json') || this.endsWith('.json', mimeOrFile)) return 'JSON';
    if (mime.includes('csv') || this.endsWith('.csv', mimeOrFile)) return 'CSV';
    if (mime.includes('xml') || this.endsWith('.xml', mimeOrFile)) return 'XML';
    if (mime.includes('text') || this.endsWith('.txt', mimeOrFile)) return 'Text';
    return mime || 'Soubor';
  }


  private endsWith(suffix: string, mimeOrFile?: string | null): boolean {
    if (!mimeOrFile) return false;
    return mimeOrFile.toLowerCase().endsWith(suffix);
  }

  downloadOutput(o: { file: string }) {
    const file = o.file;
    if (!file) return;

    this.dtdService.getOutputFileBlob(this.id, file).subscribe({
      next: res => {
        const blob = res.body!;
        const fn = this.filenameFromContentDisposition(res.headers.get('Content-Disposition')) || file;
        this.saveBlob(blob, fn);
      }
    });
  }


  openOutput(o: { file: string }) {
    this.router.navigate(['/dtd', 'list', 'output', this.id], { queryParams: { file: o.file } });
  }

  onBackToTable(): void {
    this.router.navigate(['/dtd/list']);
  }

  download(): void {
    const file = this.outputFile;
    if (!file) return;

    this.dtdService.getOutputFileBlob(this.id, file).subscribe({
      next: res => {
        const blob = res.body!;
        const fn = this.filenameFromContentDisposition(res.headers.get('Content-Disposition')) || file;
        this.saveBlob(blob, fn);
      }
    });
  }

  private saveBlob(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  private filenameFromContentDisposition(cd: string | null): string | undefined {
    if (!cd) return;
    const star = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(cd);
    if (star?.[1]) return decodeURIComponent(star[1].replace(/["']/g, ''));
    const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(cd);
    return plain?.[1];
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

export type OutputKind = 'file' | 'log';
