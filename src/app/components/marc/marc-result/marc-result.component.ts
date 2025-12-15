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

  formatJson() {
    let formattedJson = JSON.stringify(this.result, null, 2);
    formattedJson = hljs.highlight(formattedJson, { language: 'json' }).value;
    this.formattedData = this.sanitizer.bypassSecurityTrustHtml(`<pre><code class="hljs">${formattedJson}</code></pre>`);
  }

  getVufindLink(): string | null {
    const id = this.result?._source.cf_001
    if (id) {
      if (id.length > 9) {
        if (id.toLowerCase().startsWith('mzk')) {
          const trimmed = id.slice(5).trim();
          if (!trimmed) {
            return null
          };
          return 'https://vufind.mzk.cz/Record/mzk.' + this.result?._source.base + '-' + trimmed;
        }
        return null;
      }
      else {
        return 'https://vufind.mzk.cz/Record/mzk.' + this.result?._source.base + '-' + this.result?._source.cf_001;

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
