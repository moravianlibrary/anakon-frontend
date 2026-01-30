import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges, HostListener, OnInit } from '@angular/core';
import { MarcSearchService } from '../../../services/marc-search.service';
import hljs from 'highlight.js/lib/core';
import { DomSanitizer } from '@angular/platform-browser';
import { MARCResultField } from '../../../models/marc-data.model';
import { LocalStorage } from '../../../utils/local-storage.service';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-marc-result',
  templateUrl: './marc-result.component.html',
  styleUrls: ['./marc-result.component.scss']
})
export class MarcResultComponent implements OnChanges, OnInit {

  private readonly VIEW_STORAGE_KEY = 'marcResultCurrentView';

  currentView: 'json' | 'marc' | 'info' = 'info';
  isVisible: boolean = false;

  snackBarVisible: boolean = false;
  snackBarMessage = '';

  formattedData: any;

  @Input() result: any;
  @Input() index: number;
  @Input() resultsCount: number;
  marcResult: MARCResultField[] = [];

  @Output() changePageClicked = new EventEmitter<number>();
  @Output() modalClosed = new EventEmitter<any>();

  constructor(
    public marcSearchService: MarcSearchService,
    private sanitizer: DomSanitizer,
    private translate: TranslateService
  ) { }

  ngOnInit() {
    const stored = LocalStorage.getStringProperty(this.VIEW_STORAGE_KEY, 'info');

    if (stored === 'json' || stored === 'marc' || stored === 'info') {
      this.currentView = stored;
    } else {
      this.currentView = 'info';
    }
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes['result'] && this.result) {
      this.marcResult = MARCResultField.fromJsonArray(this.result._source);
      this.formatJson();
    }
  }

  get df245(): any[] {
    return this.result?._source?.df_245 ?? [];
  }

  get df100(): any[] {
    return this.result?._source?.df_100 ?? [];
  }

  get df700(): any[] {
    return this.result?._source?.df_700 ?? [];
  }

  get df260(): any[] {
    return this.result?._source?.df_260 ?? [];
  }

  get df910(): any[] {
    return this.result?._source?.df_910 ?? [];
  }

  hasDf245a(): boolean {
    return this.df245.some(t => this.hasValue(t?.a));
  }
  hasDf245b(): boolean {
    return this.df245.some(t => this.hasValue(t?.b));
  }

  hasDf100a(): boolean {
    return this.df100.some(a => this.hasValue(a?.a));
  }

  hasDf700b(): boolean {
    return this.df700.some(o => this.hasValue(o?.b));
  }

  hasDf260b(): boolean {
    return this.df260.some(p => this.hasValue(p?.b));
  }
  hasDf260c(): boolean {
    return this.df260.some(p => this.hasValue(p?.c));
  }

  hasDf910a(): boolean {
    return this.df910.some(s => this.hasValue(s?.a));
  }
  hasDf910b(): boolean {
    return this.df910.some(s => this.hasValue(s?.b));
  }

  hasAny856u(): boolean {
    const arr = this.result?._source?.df_856 ?? [];
    return Array.isArray(arr) && arr.some((l: any) => this.hasValue(l?.u));
  }


  openModal(index: number) {
    this.isVisible = true;
    this.changePageClicked.emit(index);
  }

  closeModal() {
    this.isVisible = false;
    this.modalClosed.emit();
  }

  switchView(view: 'json' | 'marc' | 'info') {
    this.currentView = view;
    LocalStorage.setStringProperty(this.VIEW_STORAGE_KEY, view);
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

  isMzk(): boolean {
    const lib = this.normStr(this.result?._source?.library);
    return lib.toLowerCase() === 'mzk';
  }


  formatJson() {
    let formattedJson = JSON.stringify(this.result, null, 2);
    formattedJson = hljs.highlight(formattedJson, { language: 'json' }).value;
    this.formattedData = this.sanitizer.bypassSecurityTrustHtml(`<pre><code class="hljs">${formattedJson}</code></pre>`);
  }

  getVufindLink(): string | null {
    const id = this.result?._source.cf_001

    const base = this.result?._source.base;

    if (!base.toLowerCase().startsWith('mzk')) {
      return null;
    }
    if (id) {
      if (id.length > 9) {
        if (id.toLowerCase().startsWith('mzk')) {
          const trimmed = id.slice(5).trim();
          if (!trimmed) { return null };
          return 'https://vufind.mzk.cz/Record/mzk.' + base + '-' + trimmed;
        }
        return null;
      }
      else {
        return 'https://vufind.mzk.cz/Record/mzk.' + base + '-' + this.result?._source.cf_001;
      }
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
      if (event.key === 'ArrowLeft') {
        this.navigateRecord('previous');
      } else if (event.key === 'ArrowRight') {
        this.navigateRecord('next');
      } else if (event.key === 'Escape' || event.key === 'Esc') {
        this.closeModal();
      }
    }
  }
}
