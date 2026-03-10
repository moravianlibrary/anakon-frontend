import { AfterViewChecked, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml, SafeResourceUrl } from '@angular/platform-browser';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError, map as rxMap } from 'rxjs/operators';
import { Dtd, DtdDefinition, DtdService } from '../../../services/dtd.service';
import hljs from 'highlight.js/lib/core';
import { TranslateService } from '@ngx-translate/core';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';

export type OutputKind = 'file' | 'log';
type ResultKind = 'csv' | 'json' | 'text' | 'unsupported' | null;

@Component({
  selector: 'app-dtd-detail',
  templateUrl: './dtd-detail.component.html',
  styleUrl: './dtd-detail.component.scss'
})
export class DtdDetailComponent implements OnInit, OnDestroy, AfterViewChecked {
  readonly INFO_TAB = '__INFO__';
  readonly LOG_FILE = '__LOG__';

  id = this.route.snapshot.paramMap.get('id')!;

  showDeleteDtdDialog = false;
  deleting = false;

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

  csvColWidths: number[] = [];

  searchInputTerm = '';
  searchHasFocus = false;

  csvDetailOpen = false;
  csvDetailRow: string[] | null = null;
  csvDetailRowIndex: number = -1;

  private sub = new Subscription();
  private csvRangeSub?: Subscription;

  @ViewChild('csvScroller') csvScroller?: CdkVirtualScrollViewport;
  @ViewChild('csvHeader', { read: ElementRef }) csvHeader?: ElementRef<HTMLElement>;
  @ViewChild('csvHeaderTable', { read: ElementRef }) csvHeaderTable?: ElementRef<HTMLTableElement>;
  @ViewChild('csvBodyTable', { read: ElementRef }) csvBodyTable?: ElementRef<HTMLTableElement>;

  constructor(
    private dtdService: DtdService,
    private route: ActivatedRoute,
    private router: Router,
    private sanitizer: DomSanitizer,
    private translate: TranslateService
  ) { }

  get selected() {
    return this.outputs.find(o => o.file === this.currentFile);
  }

  sanitizeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  extractLinks(value: any): string[] {
    const s = (value ?? '').toString();
    const matches = s.match(/https?:\/\/[^\s<>"')\]]+/gi) || [];
    const uniq: string[] = [];
    for (const m of matches) {
      const u = m.trim();
      if (!u) continue;
      if (!uniq.includes(u)) uniq.push(u);
    }
    return uniq;
  }

  openCsvRowDetail(row: string[], index: number): void {
    this.csvDetailRow = row;
    this.csvDetailRowIndex = index;
    this.csvDetailOpen = true;
  }

  closeCsvRowDetail(): void {
    this.csvDetailOpen = false;
    this.csvDetailRow = null;
    this.csvDetailRowIndex = -1;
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
            } else {
              this.selectTab(this.INFO_TAB, false);
            }
          })
        );
      })
    );

    this.sub.add(
      this.dtdService.getDtdLog(this.id).subscribe({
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

  ngAfterViewChecked() {
    const vp = this.csvScroller;
    const wrapper = this.csvHeader?.nativeElement?.closest('.table-wrapper') as HTMLElement | null;
    if (!vp || !wrapper) return;

    const scrollerEl = vp.elementRef.nativeElement as HTMLElement;
    const sbw = scrollerEl.offsetWidth - scrollerEl.clientWidth;

    wrapper.style.setProperty('--sbw', `${Math.max(0, sbw)}px`);
  }

  ngOnDestroy(): void {
    this.csvRangeSub?.unsubscribe();
    this.sub.unsubscribe();
  }

  onBack(): void {
    if (this.currentTab !== this.INFO_TAB) {
      this.selectTab(this.INFO_TAB);
      return;
    }
    this.router.navigate(['/dtd/list']);
  }

  get headerOutputLabel(): string {
    if (this.currentTab === this.INFO_TAB) return '';

    const sel = this.outputs.find(o => o.file === this.currentTab);
    if (!sel) return '';

    if (sel.kind === 'log' || sel.file === this.LOG_FILE) return 'Log';

    return sel.file;
  }

  iconForOutput(o: { file: string; mime?: string | null; kind?: OutputKind }): string {
    if (o.kind === 'log' || o.file === this.LOG_FILE) return 'document-text';

    const s = (o.mime || o.file || '').toLowerCase();

    if (s.includes('csv') || s.endsWith('.csv')) return 'grid-6';
    if (s.includes('json') || s.endsWith('.json')) return 'simcard';
    if (s.includes('text') || s.endsWith('.txt') || s.endsWith('.log')) return 'document';

    return 'document';
  }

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

  get selectedDtd(): Dtd | null {
    return this.dtd ?? null;
  }

  openDeleteDialog(evt?: Event): void {
    if (evt) evt.stopPropagation();
    this.showDeleteDtdDialog = true;
  }

  closeAnyDialog(): void {
    this.showDeleteDtdDialog = false;
    this.deleting = false;
  }

  confirmDelete(): void {
    if (!this.dtd?.id) return;

    this.deleting = true;

    this.dtdService.deleteDtd(this.dtd.id).subscribe({
      next: () => {
        this.deleting = false;
        this.showDeleteDtdDialog = false;
        this.router.navigate(['/dtd/list']);
      },
      error: () => {
        this.deleting = false;
        this.showDeleteDtdDialog = false;
      }
    });
  }

  onSearchInputChange(): void {
    this.applyCsvFilter();
  }

  private applyCsvFilter(): void {
    if (!this.csvDataRows) {
      this.csvFilteredRows = [];
      setTimeout(() => this.recalcCsvColWidths(), 0);
      return;
    }

    const term = (this.searchInputTerm || '').trim().toLowerCase();

    if (!term) {
      this.csvFilteredRows = this.csvDataRows.slice();
    } else {
      this.csvFilteredRows = this.csvDataRows.filter(row =>
        row.some(cell => (cell ?? '').toLowerCase().includes(term))
      );
    }

    setTimeout(() => this.recalcCsvColWidths(), 0);
  }

  private initCsvVirtualSync(): void {
    this.csvRangeSub?.unsubscribe();
    this.csvRangeSub = undefined;

    const vp = this.csvScroller;
    if (!vp) return;

    this.csvRangeSub = vp.renderedRangeStream.subscribe(() => {
      this.recalcCsvColWidths();
    });
  }

  private recalcCsvColWidths(): void {
    requestAnimationFrame(() => {
      const headerTable = this.csvHeaderTable?.nativeElement;
      const bodyTable = this.csvBodyTable?.nativeElement;
      const vp = this.csvScroller;
      const headerEl = this.csvHeader?.nativeElement;

      if (!headerTable || !bodyTable || !vp || !headerEl) return;

      const headCells = Array.from(
        headerTable.querySelectorAll('thead th:not(.scrollbar-spacer)')
      ) as HTMLElement[];
      if (!headCells.length) return;

      const rows = Array.from(bodyTable.querySelectorAll('tbody tr')).slice(0, 8) as HTMLTableRowElement[];
      const colCount = headCells.length;
      const widths = new Array<number>(colCount).fill(0);

      for (let i = 0; i < colCount; i++) {
        widths[i] = Math.ceil(headCells[i].getBoundingClientRect().width);
      }

      for (const r of rows) {
        const cells = Array.from(r.querySelectorAll('td:not(.scrollbar-spacer)')) as HTMLElement[];
        for (let i = 0; i < Math.min(colCount, cells.length); i++) {
          const w = Math.ceil(cells[i].getBoundingClientRect().width);
          if (w > widths[i]) widths[i] = w;
        }
      }

      const capped = widths.map(w => Math.min(350, Math.max(80, w)));

      const changed =
        this.csvColWidths.length !== colCount ||
        capped.some((w, i) => Math.abs(w - (this.csvColWidths[i] ?? 0)) > 1);

      if (changed) this.csvColWidths = capped;

      const scrollerEl = vp.elementRef.nativeElement as HTMLElement;
      const sbw = scrollerEl.offsetWidth - scrollerEl.clientWidth;

      const wrapper = headerEl.closest('.table-wrapper') as HTMLElement | null;
      if (wrapper) wrapper.style.setProperty('--sbw', `${Math.max(0, sbw)}px`);

      headerEl.scrollLeft = scrollerEl.scrollLeft;
    });
  }

  onCsvScroll(viewport: CdkVirtualScrollViewport, headerEl: HTMLElement): void {
    const scrollerEl = viewport.elementRef.nativeElement as HTMLElement;

    headerEl.scrollLeft = scrollerEl.scrollLeft;

    const sbw = scrollerEl.offsetWidth - scrollerEl.clientWidth;
    const wrapper = headerEl.closest('.table-wrapper') as HTMLElement | null;
    if (wrapper) wrapper.style.setProperty('--sbw', `${Math.max(0, sbw)}px`);
  }

  checkTextOverflow(element: HTMLElement): boolean {
    if (!element) return false;
    return element.scrollWidth > element.clientWidth;
  }

  downloadCurrent(): void {
    const file = this.currentFile;
    if (!file) return;

    this.dtdService.getOutputFileBuffer(this.id, file).subscribe({
      next: res => {
        const buf = res.body;
        if (!buf) return;
        const ct = res.headers.get('Content-Type') || 'application/octet-stream';
        const blob = new Blob([buf], { type: ct });
        const fn = this.filenameFromContentDisposition(res.headers.get('Content-Disposition')) || file;
        this.saveBlob(blob, fn);
      }
    });
  }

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

            const colCount = this.csvRows[0]?.length ?? 0;
            this.csvColWidths = Array(colCount).fill(160);

            setTimeout(() => {
              this.initCsvVirtualSync();
              this.recalcCsvColWidths();
            }, 0);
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
    this.csvRangeSub?.unsubscribe();
    this.csvRangeSub = undefined;

    this.resultKind = null;
    this.csvRows = [];
    this.csvDataRows = [];
    this.csvFilteredRows = [];
    this.csvColWidths = [];
    this.searchInputTerm = '';

    this.jsonHtml = undefined;
    this.textContent = undefined;

    this.closeCsvRowDetail();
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

  getFriendlyType(mimeOrFile?: string | null): string {
    if (mimeOrFile === this.LOG_FILE) return this.translate.instant('dtdDetail.friendlyType.log');

    const mime = (mimeOrFile || '').toLowerCase();

    if (mime.includes('json') || this.endsWith('.json', mimeOrFile)) return this.translate.instant('dtdDetail.friendlyType.json');
    if (mime.includes('csv') || this.endsWith('.csv', mimeOrFile)) return this.translate.instant('dtdDetail.friendlyType.csv');
    if (mime.includes('xml') || this.endsWith('.xml', mimeOrFile)) return this.translate.instant('dtdDetail.friendlyType.xml');
    if (mime.includes('text') || this.endsWith('.txt', mimeOrFile)) return this.translate.instant('dtdDetail.friendlyType.text');

    return mime || this.translate.instant('dtdDetail.friendlyType.file');
  }

  private endsWith(suffix: string, mimeOrFile?: string | null): boolean {
    if (!mimeOrFile) return false;
    return mimeOrFile.toLowerCase().endsWith(suffix);
  }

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
      return this.translate.instant(v ? 'dtdDetail.boolean.true' : 'dtdDetail.boolean.false');
    }
    if (Array.isArray(v)) return v.join(', ');
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (!this.csvDetailOpen) return;

    if (event.key === 'Escape') {
      this.closeCsvRowDetail();
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (this.csvDetailRowIndex > 0) {
        this.selectRowByIndex(this.csvDetailRowIndex - 1);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (this.csvDetailRowIndex < this.csvFilteredRows.length - 1) {
        this.selectRowByIndex(this.csvDetailRowIndex + 1);
      }
      return;
    }
  }

  private selectRowByIndex(index: number) {
    this.csvDetailRowIndex = index;
    this.csvDetailRow = this.csvFilteredRows[index];
    if (this.csvScroller) {
      this.csvScroller.scrollToIndex(index, 'smooth');
    }
  }
}