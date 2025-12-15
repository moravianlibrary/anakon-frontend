import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError, map as rxMap } from 'rxjs/operators';
import { Dtd, DtdDefinition, DtdService } from '../../../services/dtd.service';
import hljs from 'highlight.js/lib/core';
import { TranslateService } from '@ngx-translate/core';

export type OutputKind = 'file' | 'log';
type ResultKind = 'csv' | 'json' | 'text' | 'unsupported' | null;

@Component({
  selector: 'app-dtd-detail',
  templateUrl: './dtd-detail.component.html',
  styleUrl: './dtd-detail.component.scss'
})
export class DtdDetailComponent implements OnInit, OnDestroy {
  readonly INFO_TAB = '__INFO__';
  readonly LOG_FILE = '__LOG__';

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

  logExists = false;

  currentTab: string = this.INFO_TAB;
  currentFile?: string;
  currentMime?: string | null;

  loading = false;
  resultKind: ResultKind = null;
  jsonHtml?: SafeHtml;
  textContent?: string;

  csvRows: string[][] = [];
  csvDataRows: string[][] = [];
  csvFilteredRows: string[][] = [];

  searchInputTerm = '';
  searchHasFocus = false;

  private sub = new Subscription();

  constructor(
    private dtdService: DtdService,
    private route: ActivatedRoute,
    private router: Router,
    private sanitizer: DomSanitizer,
    private translate: TranslateService
  ) { }

  onSearchInputChange(): void {
    this.applyCsvFilter();
  }

  private applyCsvFilter(): void {
    if (!this.csvDataRows) {
      this.csvFilteredRows = [];
      return;
    }

    const term = (this.searchInputTerm || '').trim().toLowerCase();

    if (!term) {
      this.csvFilteredRows = this.csvDataRows.slice();
      return;
    }

    this.csvFilteredRows = this.csvDataRows.filter(row =>
      row.some(cell => (cell ?? '').toLowerCase().includes(term))
    );
  }

  ngOnInit(): void {
    this.sub.add(
      this.dtdService.getDtd(this.id).subscribe(d => {
        this.dtd = d;

        this.sub.add(
          this.dtdService.getDefinitionByType(d.type).subscribe(def => {
            this.def = def;

            const defs = def?.outputs ?? [];
            this.outputs = defs.map(o => ({
              file: o.file,
              mime: o.mime_type || o.mile_type || null,
              exists: false,
              checking: true,
              kind: 'file' as OutputKind
            }));

            this.outputs.push({
              file: this.LOG_FILE,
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
                    const item = this.outputs.find(x => x.file === r.file);
                    if (item) {
                      item.exists = r.exists;
                      item.mime = r.mime;
                      item.checking = false;
                    }
                  });

                  const qp = this.route.snapshot.queryParamMap.get('file');
                  const preselect = qp && this.outputs.find(o => o.file === qp && (o.exists || o.kind === 'log'));

                  if (preselect) {
                    this.selectTab(preselect.file, false);
                  } else {
                    this.selectTab(this.INFO_TAB, false);
                  }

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
            const st = (this.dtd?.status || '').toLowerCase();
            this.logExists = !!(txt && txt.length) ||
              st === 'running' || st === 'processing' || st === 'in_progress';
          },
          error: () => {
            const st = (this.dtd?.status || '').toLowerCase();
            this.logExists = st === 'running' || st === 'processing' || st === 'in_progress';
          }
        })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  // ------- navigace -------

  backToList(): void {
    this.router.navigate(['/dtd/list']);
  }

  // ------- přepínání záložek -------

  selectTab(tabId: string, updateUrl: boolean = true): void {
    if (updateUrl) {
      const queryParams = tabId === this.INFO_TAB
        ? { file: null }
        : { file: tabId };
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams,
        queryParamsHandling: 'merge'
      });
    }

    if (tabId === this.INFO_TAB) {
      this.currentTab = this.INFO_TAB;
      this.currentFile = undefined;
      this.currentMime = null;
      this.clearViewer();
      return;
    }

    const sel = this.outputs.find(o => o.file === tabId);
    if (!sel) return;

    this.currentTab = tabId;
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

    this.loadCurrent();
  }


  get selected() {
    return this.outputs.find(o => o.file === this.currentFile);
  }


  // ------- Info sekce (parametry atd.) -------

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
    if (typeof v === 'boolean') {
      return this.translate.instant(
        v ? 'dtdDetail.boolean.true' : 'dtdDetail.boolean.false'
      );
    }
    if (Array.isArray(v)) return v.join(', ');
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  }


  // ------- práce s výstupy -------

  downloadCurrent(): void {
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

  downloadOutput(o: { file: string }): void {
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

  openOutput(o: { file: string }): void {
    this.selectTab(o.file);
  }

  private saveBlob(blob: Blob, fileName: string): void {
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

  // ------- načítání obsahu výstupů -------

  private loadLogOnDemand(): void {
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

  private loadCurrent(): void {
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
            this.jsonHtml = this.formatJson(body);
          } else if (ct.includes('text/csv') || fileLower.endsWith('.csv')) {
            this.resultKind = 'csv';
            this.csvRows = this.parseCsv(body);
            this.csvDataRows = this.csvRows.length > 1 ? this.csvRows.slice(1) : [];
            this.applyCsvFilter();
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

  private clearViewer(): void {
    this.resultKind = null;
    this.csvRows = [];
    this.csvDataRows = [];
    this.csvFilteredRows = [];
    this.searchInputTerm = '';

    this.jsonHtml = undefined;
    this.textContent = undefined;
  }


  // ------- helpery pro zobrazení -------

  checkTextOverflow(element: HTMLElement): boolean {
    if (!element) return false;
    return element.scrollWidth > element.clientWidth;
  }

  getFriendlyType(mimeOrFile?: string | null): string {
    if (mimeOrFile === this.LOG_FILE) {
      return this.translate.instant('dtdDetail.friendlyType.log');
    }

    const mime = (mimeOrFile || '').toLowerCase();

    if (mime.includes('json') || this.endsWith('.json', mimeOrFile)) {
      return this.translate.instant('dtdDetail.friendlyType.json');
    }

    if (mime.includes('csv') || this.endsWith('.csv', mimeOrFile)) {
      return this.translate.instant('dtdDetail.friendlyType.csv');
    }

    if (mime.includes('xml') || this.endsWith('.xml', mimeOrFile)) {
      return this.translate.instant('dtdDetail.friendlyType.xml');
    }

    if (mime.includes('text') || this.endsWith('.txt', mimeOrFile)) {
      return this.translate.instant('dtdDetail.friendlyType.text');
    }

    return mime || this.translate.instant('dtdDetail.friendlyType.file');
  }


  private endsWith(suffix: string, mimeOrFile?: string | null): boolean {
    if (!mimeOrFile) return false;
    return mimeOrFile.toLowerCase().endsWith(suffix);
  }

  formatJson(raw: string): SafeHtml {
    let code = raw;

    try {
      const parsed = JSON.parse(raw);
      code = JSON.stringify(parsed, null, 2);
    } catch {
      code = raw;
    }

    const highlighted = hljs.highlight(code, { language: 'json' }).value;

    return this.sanitizer.bypassSecurityTrustHtml(
      `<pre><code class="hljs">${highlighted}</code></pre>`
    );
  }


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
        else if (ch === '\r') { }
        else cell += ch;
      }
    }
    pushCell();
    if (row.length > 1 || row[0] !== '') pushRow();

    return rows;
  }
}
