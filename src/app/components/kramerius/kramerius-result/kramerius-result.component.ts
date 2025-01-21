import { Component, EventEmitter, HostListener, Output } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import xmlFormatter from 'xml-formatter';
import hljs from 'highlight.js/lib/core';
import xml from 'highlight.js/lib/languages/xml';
import json from 'highlight.js/lib/languages/json';
import { DomSanitizer } from '@angular/platform-browser';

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

  viewedResultsPids: string[] = [];

  @Output() changePageClicked = new EventEmitter<number>();
  @Output() modalClosed = new EventEmitter<void>();

  constructor(public krameriusSearchService: KrameriusSearchService, private sanitizer: DomSanitizer) { }

  openModal(): void {
    this.isVisible = true;
    this.loadMetadata(this.currentView);
  }

  openFamilyModal(pid: string) {
    this.isVisible = true;
    this.krameriusSearchService.setFamilyResult(pid);
    this.loadMetadata(this.currentView);
  }

  openParentModal() {
    this.krameriusSearchService.searchResult(this.krameriusSearchService.getCurrentResult()['own_parent.pid']).subscribe((result) => {
      this.krameriusSearchService.result = result.docs[0];
      this.loadMetadata(this.currentView);
    });
  }

  closeModal(): void {
    this.viewedResultsPids = [];
    this.isVisible = false;
  }

  switchView(view: string): void {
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

    const baseUrl = this.krameriusSearchService.resultsLibrary.url;

    this.loading = true;
    this.metadataError = null;

    this.krameriusSearchService.getMetadata(pid, type, baseUrl).subscribe({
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
          if (resultIndex !== -1 && resultIndex !== this.krameriusSearchService.currentIndex) {
            this.krameriusSearchService.setCurrentIndex(resultIndex);
          }
          this.metadata = formattedData;

          if (!this.viewedResultsPids || this.viewedResultsPids.length === 0 || this.viewedResultsPids[this.viewedResultsPids.length - 1] !== pid) {
            this.viewedResultsPids.push(pid);
          }
        }

        else {
          this.metadataError = `Objekt ${(this.krameriusSearchService.getCurrentResult()['model']).toUpperCase()} neobsahuje ${type.toUpperCase()}.`
        }

        this.loading = false;
      },
      error: (error) => {
        console.log(error);

        if (error.status === 403) {
          this.metadataError = `Přístup odepřen.`;
        } else if (error.status === 404) {
          this.metadataError = `Objekt ${(this.krameriusSearchService.getCurrentResult()['model']).toUpperCase()} neobsahuje ${type.toUpperCase()}.`;
        } else {
          this.metadataError = `Objekt ${(this.krameriusSearchService.getCurrentResult()['model']).toUpperCase()} neobsahuje ${type.toUpperCase()}.`;
        }

        this.loading = false;
      },
    });
  }

  navigateRecord(direction: 'previous' | 'next'): void {
    const currentIndex = this.krameriusSearchService.currentIndex;
    if (direction === 'previous' && currentIndex > 0) {
      this.krameriusSearchService.setCurrentIndex(currentIndex - 1);
      this.loadMetadata(this.currentView);

    } else if (
      direction === 'next' &&
      currentIndex < this.krameriusSearchService.results.length - 1
    ) {
      this.krameriusSearchService.setCurrentIndex(currentIndex + 1);
      this.loadMetadata(this.currentView);

    }
  }

  backToPrevResultClicked() {
    const currentPid = this.viewedResultsPids.pop();
    const pid = this.viewedResultsPids.pop();
    console.log(pid);
    console.log(this.viewedResultsPids);



    this.loadMetadata(this.currentView, pid);
  }

  copyResultId(id: string): void {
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
        this.closeModal();
      }
    }
  }
}
