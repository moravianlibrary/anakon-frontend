import { Component, EventEmitter, HostListener, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { MarcSearchService } from '../../../services/marc-search.service';
import hljs from 'highlight.js/lib/core';
import { DomSanitizer } from '@angular/platform-browser';
import { MARCResultField } from '../../../models/marc-data.model';
import { LocalStorage } from '../../../utils/local-storage.service';
import { TranslateService } from '@ngx-translate/core';
import { RegistrDigitalizaceApiService } from '../../../services/registr-digitalizace-api.service';

type RdczInfo = { url: string; owner: string; ccnbs: string[]; uiUrl: string; titulId?: string | number };
type RdczPair = { label: string; value: string; isPre?: boolean; isLink?: boolean };

@Component({
  selector: 'app-marc-result',
  templateUrl: './marc-result.component.html',
  styleUrls: ['./marc-result.component.scss']
})
export class MarcResultComponent implements OnChanges, OnInit {
  private readonly VIEW_STORAGE_KEY = 'marcResultCurrentView';

  currentView: 'json' | 'marc' | 'info' | 'rdcz' = 'info';
  isVisible: boolean = false;

  snackBarVisible: boolean = false;
  snackBarMessage = '';

  formattedData: any;

  @Input() result: any;
  @Input() index: number;
  @Input() resultsCount: number;

  @Input() rdczEnabled: boolean = false;
  @Input() rdczInfo: RdczInfo | null = null;

  marcResult: MARCResultField[] = [];

  rdczLoading = false;
  rdczError = '';
  rdczDocs: any[] = [];
  rdczPairs: RdczPair[] = [];

  @Output() changePageClicked = new EventEmitter<number>();
  @Output() modalClosed = new EventEmitter<any>();

  constructor(
    public marcSearchService: MarcSearchService,
    private sanitizer: DomSanitizer,
    private translate: TranslateService,
    private rdApi: RegistrDigitalizaceApiService
  ) { }

  ngOnInit() {
    const stored = LocalStorage.getStringProperty(this.VIEW_STORAGE_KEY, 'info');
    if (stored === 'json' || stored === 'marc' || stored === 'info' || stored === 'rdcz') {
      this.currentView = stored;
    } else {
      this.currentView = 'info';
    }

    if (this.currentView === 'rdcz' && !this.canShowRdczTab) {
      this.currentView = 'info';
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['result'] && this.result) {
      this.marcResult = MARCResultField.fromJsonArray(this.result._source);
      this.formatJson();

      if (this.currentView === 'rdcz') {
        if (this.canShowRdczTab) this.ensureRdczLoaded();
        else this.currentView = 'info';
      }
    }

    if (changes['rdczInfo'] || changes['rdczEnabled']) {
      if (this.currentView === 'rdcz') {
        if (this.canShowRdczTab) this.ensureRdczLoaded();
        else this.currentView = 'info';
      }
    }
  }

  get canShowRdczTab(): boolean {
    return !!this.rdczEnabled && !!this.rdczInfo;
  }

  private ensureRdczLoaded(): void {
    this.rdczError = '';
    this.rdczDocs = [];
    this.rdczPairs = [];

    const info = this.rdczInfo;
    if (!info) return;

    const pairs: RdczPair[] = [];
    if (info.uiUrl) pairs.push({ label: 'RD UI', value: info.uiUrl, isLink: true });
    if (info.url) pairs.push({ label: 'RD URL', value: info.url, isLink: true });
    if (info.owner) pairs.push({ label: 'Vlastník', value: info.owner });
    if (info.ccnbs?.length) pairs.push({ label: 'CCNB', value: info.ccnbs.join(', ') });
    if (info.titulId !== undefined && info.titulId !== null && String(info.titulId).trim() !== '') {
      pairs.push({ label: 'Titul ID', value: String(info.titulId) });
    }
    this.rdczPairs = pairs;

    const titulId = info.titulId;
    if (titulId === undefined || titulId === null || String(titulId).trim() === '') return;
    if (this.rdczLoading) return;

    this.rdczLoading = true;
    this.rdApi.searchDigObjektByTitulId(titulId).subscribe({
      next: (res: any) => {
        const docs = res?.response?.docs ?? [];
        this.rdczDocs = Array.isArray(docs) ? docs : [];
        this.rdczPairs = [...this.rdczPairs, ...this.objectToPairs(this.rdczDocs)];
        this.rdczLoading = false;
      },
      error: () => {
        this.rdczLoading = false;
        this.rdczError = this.translate.instant('marcResult.rdcz.load_error');
      }
    });
  }

  private objectToPairs(docs: any[]): RdczPair[] {
    if (!Array.isArray(docs) || docs.length === 0) return [];
    const pairs: RdczPair[] = [];
    docs.forEach((doc, i) => {
      const prefix = docs.length > 1 ? `digobjekt[${i + 1}].` : '';
      const keys = Object.keys(doc || {}).sort((a, b) => a.localeCompare(b));
      keys.forEach(k => {
        const v = (doc || {})[k];
        if (v === undefined || v === null) return;

        if (typeof v === 'string') {
          const s = v.trim();
          if (!s) return;
          const isLink = /^https?:\/\/\S+$/i.test(s);
          pairs.push({ label: `${prefix}${k}`, value: s, isLink });
          return;
        }

        if (typeof v === 'number' || typeof v === 'boolean') {
          const s = String(v).trim();
          if (!s) return;
          pairs.push({ label: `${prefix}${k}`, value: s });
          return;
        }

        const json = JSON.stringify(v, null, 2);
        if (!json || json === '""' || json === 'null' || json === '[]' || json === '{}') return;
        pairs.push({ label: `${prefix}${k}`, value: json, isPre: true });
      });
    });
    return pairs;
  }


  openModal(index: number) {
    this.isVisible = true;
    this.changePageClicked.emit(index);
    if (this.currentView === 'rdcz') {
      if (this.canShowRdczTab) this.ensureRdczLoaded();
      else this.currentView = 'info';
    }
  }

  closeModal() {
    this.isVisible = false;
    this.modalClosed.emit();
  }

  switchView(view: 'json' | 'marc' | 'info' | 'rdcz') {
    if (view === 'rdcz' && !this.canShowRdczTab) return;
    this.currentView = view;
    LocalStorage.setStringProperty(this.VIEW_STORAGE_KEY, view);
    if (view === 'rdcz') this.ensureRdczLoaded();
  }

  navigateRecord(direction: 'previous' | 'next') {
    if (direction === 'previous' && this.index > 0) {
      if (this.index > this.marcSearchService.searchFrom()) {
        this.changePageClicked.emit(this.index - 1);
      }
    } else if (direction === 'next' && this.index < this.resultsCount - 1) {
      if (this.index < this.marcSearchService.searchFrom() + this.marcSearchService.itemsPerPage - 1) {
        this.changePageClicked.emit(this.index + 1);
      }
    }
  }

  private normStr(v: any): string {
    return (v ?? '').toString().trim();
  }

  hasValue(v: any): boolean {
    if (Array.isArray(v)) {
      return v.some(x => this.hasValue(x));
    }
    return this.normStr(v) !== '' && this.normStr(v) !== '-';
  }

  formatJson() {
    let formattedJson = JSON.stringify(this.result, null, 2);
    formattedJson = hljs.highlight(formattedJson, { language: 'json' }).value;
    this.formattedData = this.sanitizer.bypassSecurityTrustHtml(`<pre><code class="hljs">${formattedJson}</code></pre>`);
  }

  get df245(): any[] { return this.result?._source?.df_245 ?? []; }
  get df100(): any[] { return this.result?._source?.df_100 ?? []; }
  get df700(): any[] { return this.result?._source?.df_700 ?? []; }
  get df260(): any[] { return this.result?._source?.df_260 ?? []; }
  get df910(): any[] { return this.result?._source?.df_910 ?? []; }

  hasDf245a(): boolean { return this.df245.some(t => this.hasValue(t?.a)); }
  hasDf245b(): boolean { return this.df245.some(t => this.hasValue(t?.b)); }
  hasDf100a(): boolean { return this.df100.some(a => this.hasValue(a?.a)); }
  hasDf700b(): boolean { return this.df700.some(o => this.hasValue(o?.b)); }
  hasDf260b(): boolean { return this.df260.some(p => this.hasValue(p?.b)); }
  hasDf260c(): boolean { return this.df260.some(p => this.hasValue(p?.c)); }
  hasDf910a(): boolean { return this.df910.some(s => this.hasValue(s?.a)); }
  hasDf910b(): boolean { return this.df910.some(s => this.hasValue(s?.b)); }

  hasAny856u(): boolean {
    const arr = this.result?._source?.df_856 ?? [];
    return Array.isArray(arr) && arr.some((l: any) => this.hasValue(l?.u));
  }

  getVufindLink(): string | null {
    const id = this.result?._source.cf_001
    const base = this.result?._source.base;

    if (!base.toLowerCase().startsWith('mzk')) return null;

    if (id) {
      if (id.length > 9) {
        if (id.toLowerCase().startsWith('mzk')) {
          const trimmed = id.slice(5).trim();
          if (!trimmed) return null;
          return 'https://vufind.mzk.cz/Record/mzk.' + base + '-' + trimmed;
        }
        return null;
      }
      return 'https://vufind.mzk.cz/Record/mzk.' + base + '-' + this.result?._source.cf_001;
    }
    return null;
  }

  copyResultId(id: string) {
    if (id) {
      navigator.clipboard.writeText(id).then(
        () => {
          this.snackBarVisible = true;
          this.snackBarMessage = this.translate.instant('marcResult.snackbar_copied', { id });
          setTimeout(() => {
            this.snackBarVisible = false;
            this.snackBarMessage = '';
          }, 2000);
        },
        (err) => {
          this.snackBarVisible = true;
          this.snackBarMessage = this.translate.instant('marcResult.snackbar_failed', { error: err });
        }
      );
    }
  }

  closeSnackBar() {
    this.snackBarVisible = false;
    this.snackBarMessage = '';
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isVisible) {
      if (event.key === 'ArrowLeft') this.navigateRecord('previous');
      else if (event.key === 'ArrowRight') this.navigateRecord('next');
      else if (event.key === 'Escape' || event.key === 'Esc') this.closeModal();
    }
  }
}