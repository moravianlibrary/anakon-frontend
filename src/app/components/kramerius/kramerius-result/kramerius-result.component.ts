import { Component, EventEmitter, HostListener, Output } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import xmlFormatter from 'xml-formatter';
import hljs from 'highlight.js/lib/core';
import xml from 'highlight.js/lib/languages/xml';
import json from 'highlight.js/lib/languages/json';
import { DomSanitizer } from '@angular/platform-browser';
import { KrameriusViewState } from '../../../models/kramerius-view-state.model';
import { TranslateService } from '@ngx-translate/core';

hljs.registerLanguage('xml', xml);
hljs.registerLanguage('json', json);

@Component({
  selector: 'app-kramerius-result',
  templateUrl: './kramerius-result.component.html',
  styleUrls: ['./kramerius-result.component.scss']
})
export class KrameriusResultComponent {
  currentView: string = 'mods';
  isVisible = false;
  loading = false;
  metadataError: string | null = null;
  metadata: any;

  children: any[] = [];
  childrenSortField: string = '';
  childrenSortDir: 'asc' | 'desc' = 'asc';

  snackBarVisible = false;
  snackBarMessage = '';
  snackBarType: 'info' | 'error' = 'info';


  viewedResultsPidsAndStates: KrameriusViewState[] = [];

  @Output() changePageClicked = new EventEmitter<number>();
  @Output() modalClosed = new EventEmitter<void>();

  viewsList: string[] = ['data', 'mods', 'solr', 'ocr', 'alto', 'info', 'image', 'potomci'];

  constructor(
    public krameriusSearchService: KrameriusSearchService,
    private sanitizer: DomSanitizer,
    private translate: TranslateService

  ) { }

  openModal(): void {
    this.isVisible = true;
    this.loadMetadata(this.currentView);
  }

  onCloseModal(): void {
    this.viewedResultsPidsAndStates = [];
    this.isVisible = false;
    this.krameriusSearchService.currentSolrRecord = null;
    this.krameriusSearchService.currentRecordPid = '';
    this.modalClosed.emit();
  }

  onOpenFamilyModal(pid: string) {
    this.isVisible = true;
    this.krameriusSearchService.setFamilyResult(pid);
    this.loading = true;
    this.loadMetadata(this.currentView);
  }

  onOpenParentModal() {
    this.loading = true;
    this.krameriusSearchService.getRecordByPid(this.krameriusSearchService.getCurrentResult()['own_parent.pid'])
      .subscribe((result) => {
        this.krameriusSearchService.currentSolrRecord = result.docs[0];
        this.loadMetadata(this.currentView);
      });
  }
  onOpenInNewTab(view: string): void {
    this.currentView = view;
    const currentResult = this.krameriusSearchService.getCurrentResult();
    if (!currentResult) {
      this.metadataError = this.translate.instant('krameriusResult.error_no_result_selected');
      return;
    }
    const pid = currentResult.pid;
    const url = this.krameriusSearchService.getViewUrl(view, pid);
    if (url) window.open(url, '_blank');
  }

  loadMetadata(type: string, pidInput: string = ''): void {
    let pid: string;

    if (pidInput === '') {
      const currentResult = this.krameriusSearchService.getCurrentResult();
      if (!currentResult) {
        this.metadataError = this.translate.instant('krameriusResult.error_no_result_selected');
        return;
      }
      pid = currentResult.pid;
    } else {
      pid = pidInput;
    }

    const baseUrl = this.krameriusSearchService.recordsLibrary.url;
    this.loading = true;
    this.metadataError = null;

    this.krameriusSearchService.getRecordMetadata(pid, type, baseUrl).subscribe({
      next: (data) => {
        if (data) {
          let formattedData = data;
          if (type === 'mods' || type === 'alto') {
            let formattedXml = xmlFormatter(data, { indentation: '  ', collapseContent: true });
            formattedXml = hljs.highlight(formattedXml, { language: 'xml' }).value;
            formattedData = this.sanitizer
              .bypassSecurityTrustHtml(`<pre><code class="hljs">${formattedXml}</code></pre>`);
          }
          if (type === 'solr' || type === 'info') {
            let formattedJson = JSON.stringify(data, null, 2);
            formattedJson = hljs.highlight(formattedJson, { language: 'json' }).value;
            formattedData = this.sanitizer
              .bypassSecurityTrustHtml(`<pre><code class="hljs">${formattedJson}</code></pre>`);
          }

          const resultIndex = this.krameriusSearchService.findResultIndex(pid);
          if (resultIndex !== -1 && resultIndex !== this.krameriusSearchService.currentRecordIndex) {
            this.krameriusSearchService.changeCurrentRecordByIndex(resultIndex);
            this.changePageClicked.emit(resultIndex);
          }

          if (type === 'potomci') {
            this.children = Array.isArray(data) ? [...data] : [];
            this.applyChildrenSort();
          }

          this.metadata = formattedData;

          if (!this.viewedResultsPidsAndStates.length ||
            this.viewedResultsPidsAndStates[this.viewedResultsPidsAndStates.length - 1].pid !== pid) {
            this.viewedResultsPidsAndStates.push(KrameriusViewState.create(pid, this.currentView));
          }
        } else {
          const model = this.krameriusSearchService.getCurrentResult()?.['model'];
          this.metadataError = this.translate.instant('krameriusResult.error_missing_view', {
            model: (model || '').toUpperCase(),
            view: type.toUpperCase()
          });

          if (!this.viewedResultsPidsAndStates.length ||
            this.viewedResultsPidsAndStates[this.viewedResultsPidsAndStates.length - 1].pid !== pid) {
            this.viewedResultsPidsAndStates.push(KrameriusViewState.create(pid, this.currentView));
          }
        }
        this.loading = false;
      },
      error: (error) => {
        if (error.status === 403) {
          this.metadataError = this.translate.instant('krameriusResult.error_access_denied');
        } else {
          const model = this.krameriusSearchService.getCurrentResult()?.['model'];
          this.metadataError = this.translate.instant('krameriusResult.error_missing_view', {
            model: (model || '').toUpperCase(),
            view: type.toUpperCase()
          });
        }

        if (!this.viewedResultsPidsAndStates.length ||
          this.viewedResultsPidsAndStates[this.viewedResultsPidsAndStates.length - 1].pid !== pid) {
          this.viewedResultsPidsAndStates.push(KrameriusViewState.create(pid, this.currentView));
        }
        this.loading = false;
      }
    });
  }


  private showSnackBar(messageKey: string, type: 'info' | 'error' = 'info') {
    this.snackBarMessage = this.translate.instant(messageKey);
    this.snackBarType = type;
    this.snackBarVisible = true;

    setTimeout(() => {
      this.snackBarVisible = false;
      this.snackBarMessage = '';
    }, 3000);
  }

  onCopyResultId(id: string): void {
    if (!id) return;

    navigator.clipboard.writeText(id).then(
      () => this.showSnackBar('krameriusResult.copy_success', 'info'),
      () => this.showSnackBar('krameriusResult.copy_error', 'error')
    );
  }

  closeSnackBar() {
    this.snackBarVisible = false;
    this.snackBarMessage = '';
  }

  onSwitchView(view: string): void {
    this.currentView = view;
    this.loadMetadata(view);
  }

  onSortChildren(field: string): void {
    if (this.childrenSortField === field) {
      this.childrenSortDir = this.childrenSortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.childrenSortField = field;
      this.childrenSortDir = 'asc';
    }
    this.applyChildrenSort();
  }

  private applyChildrenSort(): void {
    if (!this.children || !this.childrenSortField) {
      return;
    }

    const field = this.childrenSortField;
    const dir = this.childrenSortDir;

    this.children = [...this.children].sort((a, b) => {
      const va = (a?.[field] ?? '').toString();
      const vb = (b?.[field] ?? '').toString();

      const cmp = va.localeCompare(vb, 'cs', { sensitivity: 'base', numeric: true });
      return dir === 'asc' ? cmp : -cmp;
    });
  }


  navigateRecord(direction: 'previous' | 'next'): void {
    const currentIndex = this.krameriusSearchService.currentRecordIndex;
    if (direction === 'previous' && currentIndex > 0) {
      const next = currentIndex - 1;
      this.krameriusSearchService.changeCurrentRecordByIndex(next);
      this.changePageClicked.emit(next);
      this.loadMetadata(this.currentView);
    } else if (direction === 'next' &&
      currentIndex < this.krameriusSearchService.solrDataForTable.length - 1) {
      const next = currentIndex + 1;
      this.krameriusSearchService.changeCurrentRecordByIndex(next);
      this.changePageClicked.emit(next);
      this.loadMetadata(this.currentView);
    }
  }

  onBackToPrevResult() {
    this.loading = true;
    this.viewedResultsPidsAndStates.pop();
    const result = this.viewedResultsPidsAndStates.pop();

    this.krameriusSearchService.getRecordByPid(result?.pid || '').subscribe((response) => {
      this.krameriusSearchService.currentSolrRecord = response.docs[0];
      this.krameriusSearchService.currentRecordPid = result?.pid || '';
      this.currentView = result?.view || '';
      const idx = this.krameriusSearchService.findResultIndex(this.krameriusSearchService.currentRecordPid);
      if (idx >= 0) {
        this.krameriusSearchService.changeCurrentRecordByIndex(idx);
        this.changePageClicked.emit(idx);
      }
      this.loadMetadata(this.currentView, result?.pid || '');
    });
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (!this.isVisible) return;
    if (event.key === 'ArrowLeft') this.navigateRecord('previous');
    else if (event.key === 'ArrowRight') this.navigateRecord('next');
    else if (event.key === 'Escape') this.onCloseModal();
  }
}
