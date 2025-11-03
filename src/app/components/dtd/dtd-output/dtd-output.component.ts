import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError, map as rxMap } from 'rxjs/operators';
import { Dtd, DtdDefinition, DtdService } from '../../../services/dtd.service';
import { OutputKind } from '../dtd-detail/dtd-detail.component';

type ResultKind = 'csv' | 'json' | 'text' | 'unsupported' | null;

@Component({
  selector: 'app-dtd-output',
  templateUrl: './dtd-output.component.html',
  styleUrls: ['./dtd-output.component.scss']
})
export class DtdOutputComponent implements OnInit, OnDestroy {
  id = this.route.snapshot.paramMap.get('id')!;
  dtd?: Dtd;
  def?: DtdDefinition;

  outputs: Array<{
    file: string;
    mime?: string | null;
    exists: boolean;
    checking: boolean;
    kind?: OutputKind;
  }> = [];

  // aktuálně zvolený výstup
  currentFile?: string;
  currentMime?: string | null;

  // viewer stav
  loading = false;
  resultKind: ResultKind = null;
  csvRows: string[][] = [];
  jsonHtml?: SafeHtml;
  textContent?: string;

  private sub = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private dtdService: DtdService,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    // načti DTD + definici + dostupnost všech výstupů
    this.sub.add(
      this.dtdService.getDtd(this.id).subscribe(d => {
        this.dtd = d;
        this.sub.add(
          this.dtdService.getDefinitionByType(d.type).subscribe(def => {
            const defs = def?.outputs ?? [];
            this.outputs = defs.map(o => ({
              file: o.file,
              mime: o.mime_type || o.mile_type || null,
              exists: false,
              checking: true,
              kind: 'file' as OutputKind
            }));

            this.outputs.push({
              file: '__LOG__',
              mime: 'text/plain',
              exists: true,
              checking: false,
              kind: 'log'
            });

            const headCalls = this.outputs
              .filter(o => o.kind !== 'log')
              .map(o =>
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
                    const item = this.outputs.find(x => x.file === r.file)!;
                    item.exists = r.exists;
                    item.mime = r.mime;
                    item.checking = false;
                  });

                  const qp = this.route.snapshot.queryParamMap.get('file');
                  const preselect = qp && this.outputs.find(o => o.file === qp && o.exists);
                  const firstAvailable = this.outputs.find(o => o.kind === 'file' && o.exists);
                  const logTab = this.outputs.find(o => o.kind === 'log');

                  const sel = preselect || firstAvailable || logTab;
                  if (sel) this.selectOutput(sel.file);
                })
              );
            }

          })
        );
      })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  // -------- UI akce --------

  backToList() {
    this.router.navigate(['/dtd/list', this.id]);
  }

  selectOutput(file: string) {
    const sel = this.outputs.find(o => o.file === file);
    if (!sel) return;

    this.currentFile = sel.file;
    this.currentMime = sel.mime || null;

    if (sel.kind === 'log') {
      this.loadLogOnDemand();
      return;
    }

    if (!sel.exists) {
      this.clearViewer();
      this.resultKind = 'unsupported';
      return;
    }

    this.loadCurrent(); // původní načtení (file)
  }


  private loadLogOnDemand() {
    this.loading = true;
    this.clearViewer();

    this.sub.add(
      this.dtdService.getDtdLog(this.id).subscribe({
        next: txt => {
          this.resultKind = 'text';
          this.textContent = txt || '';
          this.loading = false;
        },
        error: () => {
          this.loading = false;
          this.resultKind = 'unsupported';
        }
      })
    );
  }


  get selected() {
    return this.outputs.find(o => o.file === this.currentFile);
  }

  downloadCurrent() {
    const file = this.currentFile;
    if (!file) return;

    this.dtdService.getOutputFileBuffer(this.id, file).subscribe({
      next: res => {
        const buf = res.body;
        if (!buf) { console.error('Download: empty body'); return; }
        const ct = res.headers.get('Content-Type') || 'application/octet-stream';
        const blob = new Blob([buf], { type: ct });
        const fn = this.filenameFromContentDisposition(res.headers.get('Content-Disposition')) || file;
        this.saveBlob(blob, fn);
      },
      error: err => console.error('Download failed', err)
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
    // filename*=UTF-8''nazev.csv OR filename="nazev.csv" OR filename=nazev.csv
    const star = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(cd);
    if (star?.[1]) return decodeURIComponent(star[1].replace(/["']/g, ''));
    const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(cd);
    return plain?.[1];
  }

  // -------- načtení & zobrazení --------

  private loadCurrent() {
    // snapshot hodnot ještě před async voláním
    const file = this.currentFile;
    const mimeHint = (this.currentMime || '').toLowerCase();

    if (!file) {
      this.clearViewer();
      this.resultKind = 'unsupported';
      return;
    }

    this.loading = true;
    this.clearViewer();

    this.sub.add(
      this.dtdService.getOutputFileText(this.id, file).subscribe({
        next: res => {
          const body = res.body ?? '';
          const ct = (res.headers.get('Content-Type') || mimeHint).toLowerCase();
          const fileLower = file.toLowerCase();

          if (ct.includes('application/json') || ct.includes('+json') || fileLower.endsWith('.json')) {
            this.resultKind = 'json';
            this.jsonHtml = this.formatJsonHtml(body);
          } else if (ct.includes('text/csv') || fileLower.endsWith('.csv')) {
            this.resultKind = 'csv';
            this.csvRows = this.parseCsv(body);
          } else if (ct.startsWith('text/')) {
            this.resultKind = 'text';
            this.textContent = body;
          } else {
            this.resultKind = 'unsupported';
          }

          this.loading = false;
        },
        error: () => {
          this.loading = false;
          this.resultKind = 'unsupported';
        }
      })
    );
  }


  private clearViewer() {
    this.resultKind = null;
    this.csvRows = [];
    this.jsonHtml = undefined;
    this.textContent = undefined;
  }

  // -------- helpery (stejné jako v detailu) --------

  checkTextOverflow(element: HTMLElement): boolean {
    if (!element) return false;
    return element.scrollWidth > element.clientWidth;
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

  private formatJsonHtml(raw: string): SafeHtml {
    let formatted = '';
    try {
      const obj = JSON.parse(raw);
      let pretty = JSON.stringify(obj, null, 2);

      const w: any = window as any;
      if (w.hljs?.highlight) {
        const html = w.hljs.highlight(pretty, { language: 'json' }).value;
        formatted = `<pre><code class="hljs">${html}</code></pre>`;
      } else {
        formatted = `<pre><code>${this.escapeHtml(pretty)}</code></pre>`;
      }
    } catch {
      formatted = `<pre><code>${this.escapeHtml(raw)}</code></pre>`;
    }
    return this.sanitizer.bypassSecurityTrustHtml(formatted);
  }

  private escapeHtml(s: string): string {
    return s.replace(/[&<>"']/g, ch =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[ch]
    );
  }

  /** Jednoduchý CSV parser (podpora uvozovek) */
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
          if (peek === '"') { cell += '"'; i++; }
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
