import { Component, EventEmitter, HostListener, Output } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import xmlFormatter from 'xml-formatter';
import hljs from 'highlight.js/lib/core';
import xml from 'highlight.js/lib/languages/xml';
import json from 'highlight.js/lib/languages/json';
import { DomSanitizer } from '@angular/platform-browser';
import { KrameriusViewState } from '../../../models/kramerius-view-state.model';

hljs.registerLanguage('xml', xml);
hljs.registerLanguage('json', json);


@Component({
  selector: 'app-kramerius-result',
  templateUrl: './kramerius-result.component.html',
  styleUrls: ['./kramerius-result.component.scss']
})
export class KrameriusResultComponent {

  currentView: string = 'mods';
  isVisible: boolean = false;
  loading: boolean = false;
  metadataError: string | null = null;
  metadata: any;

  viewedResultsPidsAndStates: KrameriusViewState[] = [];

  @Output() changePageClicked = new EventEmitter<number>();
  @Output() modalClosed = new EventEmitter<void>();

  viewsList: string[] = [
    'údaje',
    'mods',
    'solr',
    'ocr',
    'alto',
    'info',
    'image',
    'potomci'
  ];

  constructor(
    public krameriusSearchService: KrameriusSearchService,
    private sanitizer: DomSanitizer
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

  }

  onOpenFamilyModal(pid: string) {
    this.isVisible = true;
    this.krameriusSearchService.setFamilyResult(pid);
    this.loading = true;
    this.loadMetadata(this.currentView);
  }

  onOpenParentModal() {
    this.loading = true;
    this.krameriusSearchService.getRecordByPid(this.krameriusSearchService.getCurrentResult()['own_parent.pid']).subscribe((result) => {
      this.krameriusSearchService.currentSolrRecord = result.docs[0];
      this.loadMetadata(this.currentView);
    });
  }

  onOpenInNewTab(view: string): void {
    this.currentView = view;

    let pid: string;

    const currentResult = this.krameriusSearchService.getCurrentResult();
    if (!currentResult) {
      this.metadataError = 'Žádný výsledek není vybrán.';
      return;
    }
    pid = currentResult.pid;


    let url = this.krameriusSearchService.getViewUrl(view, pid)
    if (url) {
      window.open(url, '_blank');
    }
  }

  onSwitchView(view: string): void {
    this.currentView = view;
    this.loadMetadata(view);
  }

  loadMetadata(type: string, pidInput: string = ''): void {
    let pid: string;

    if (pidInput === '') {
      const currentResult = this.krameriusSearchService.getCurrentResult();
      if (!currentResult) {
        this.metadataError = 'Žádný výsledek není vybrán.';
        return;
      }
      pid = currentResult.pid;
    }
    else {
      pid = pidInput
    }

    const baseUrl = this.krameriusSearchService.recordsLibrary.url;

    this.loading = true;
    this.metadataError = null;

    this.krameriusSearchService.getRecordMetadata(pid, type, baseUrl).subscribe({
      next: (data) => {
        if (data) {
          let formattedData = data;
          if (type === 'mods' || type === 'alto') {
            let formattedXml = xmlFormatter(data, {
              indentation: '  ',
              collapseContent: true,
            });
            formattedXml = hljs.highlight(formattedXml, { language: 'xml' }).value;
            formattedData = this.sanitizer.bypassSecurityTrustHtml(`<pre><code class="hljs>${formattedXml}</code></pre>`);
          }
          if (type === 'solr' || type === 'info') {
            let formattedJson = JSON.stringify(data, null, 2);
            formattedJson = hljs.highlight(formattedJson, { language: 'json' }).value;
            formattedData = this.sanitizer.bypassSecurityTrustHtml(`<pre><code class="hljs">${formattedJson}</code></pre>`);
          }
          const resultIndex = this.krameriusSearchService.findResultIndex(pid);
          if (resultIndex !== -1 && resultIndex !== this.krameriusSearchService.currentRecordIndex) {
            this.krameriusSearchService.changeCurrentRecordByIndex(resultIndex);
          }
          this.metadata = formattedData;

          if (!this.viewedResultsPidsAndStates || this.viewedResultsPidsAndStates.length === 0 || this.viewedResultsPidsAndStates[this.viewedResultsPidsAndStates.length - 1].pid !== pid) {
            this.viewedResultsPidsAndStates.push(KrameriusViewState.create(pid, this.currentView));
          }
        }

        else {
          this.metadataError = `Objekt ${(this.krameriusSearchService.getCurrentResult()['model']).toUpperCase()} neobsahuje ${type.toUpperCase()}.`
          if (!this.viewedResultsPidsAndStates || this.viewedResultsPidsAndStates.length === 0 || this.viewedResultsPidsAndStates[this.viewedResultsPidsAndStates.length - 1].pid !== pid) {
            this.viewedResultsPidsAndStates.push(KrameriusViewState.create(pid, this.currentView));
          }
        }

        this.loading = false;
      },
      error: (error) => {
        if (error.status === 403) {
          this.metadataError = `Přístup odepřen.`;
        } else if (error.status === 404) {
          this.metadataError = `Objekt ${(this.krameriusSearchService.getCurrentResult()['model']).toUpperCase()} neobsahuje ${type.toUpperCase()}.`;
        } else {
          this.metadataError = `Objekt ${(this.krameriusSearchService.getCurrentResult()['model']).toUpperCase()} neobsahuje ${type.toUpperCase()}.`;
        }

        if (!this.viewedResultsPidsAndStates || this.viewedResultsPidsAndStates.length === 0 || this.viewedResultsPidsAndStates[this.viewedResultsPidsAndStates.length - 1].pid !== pid) {
          this.viewedResultsPidsAndStates.push(KrameriusViewState.create(pid, this.currentView));
        }

        this.loading = false;
      },
    });
  }

  navigateRecord(direction: 'previous' | 'next'): void {
    const currentIndex = this.krameriusSearchService.currentRecordIndex;
    if (direction === 'previous' && currentIndex > 0) {
      this.krameriusSearchService.changeCurrentRecordByIndex(currentIndex - 1);
      this.loadMetadata(this.currentView);

    } else if (
      direction === 'next' &&
      currentIndex < this.krameriusSearchService.solrDataForTable.length - 1
    ) {
      this.krameriusSearchService.changeCurrentRecordByIndex(currentIndex + 1);
      this.loadMetadata(this.currentView);

    }
  }

  onBackToPrevResult() {
    this.loading = true;
    const currentPid = this.viewedResultsPidsAndStates.pop();
    const result = this.viewedResultsPidsAndStates.pop();

    this.krameriusSearchService.getRecordByPid(result?.pid || '').subscribe((response) => {
      const baseUrl = `https://dk.kramerius.org/${this.krameriusSearchService.recordsLibrary.code}/`;
      const url = `${baseUrl}uuid/${response['pid']}`;
      this.krameriusSearchService.currentSolrRecord = response.docs[0];
      this.krameriusSearchService.currentRecordPid = result?.pid || '';
      this.currentView = result?.view || ''
      this.loadMetadata(this.currentView, result?.pid || '');

    });
  }

  onCopyResultId(id: string): void {
    if (id) {
      navigator.clipboard.writeText(id).then(
        () => alert('PID zkopírováno do schránky'),
        () => alert('Nepodařilo se zkopírovat PID')
      );
    }
  }

  formatXml(xml: string): string {
    if (xml !== undefined) {
      const formatted = xml
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br/>')
        .replace(/ /g, '&nbsp;');
      return `<pre>${formatted}</pre>`;
    }
    return '';
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (this.isVisible) {
      if (event.key === 'ArrowLeft') {
        this.navigateRecord('previous');
      } else if (event.key === 'ArrowRight') {
        this.navigateRecord('next');
      } else if (event.key === 'Escape') {
        this.onCloseModal();
      }
    }
  }
}
