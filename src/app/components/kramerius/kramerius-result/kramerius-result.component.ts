import { Component, EventEmitter, HostListener, Output } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';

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

  @Output() changePageClicked = new EventEmitter<number>();
  @Output() modalClosed = new EventEmitter<void>();

  constructor(public krameriusSearchService: KrameriusSearchService) { }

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
    this.isVisible = false;
  }

  switchView(view: string): void {
    this.currentView = view;
    this.loadMetadata(view);
  }

  loadMetadata(type: string): void {
    const currentResult = this.krameriusSearchService.getCurrentResult();
    if (!currentResult) {
      this.metadataError = 'Žádný výsledek není vybrán.';
      return;
    }

    const pid = currentResult.pid;
    const baseUrl = this.krameriusSearchService.resultsLibrary.url;

    this.loading = true;
    this.metadataError = null;

    this.krameriusSearchService.getMetadata(pid, type, baseUrl).subscribe({
      next: (data) => {
        if (data) {
          this.metadata = data;
        }
        else {
          this.metadataError = `Objekt ${(this.krameriusSearchService.getCurrentResult()['model']).toUpperCase()} neobsahuje ${type.toUpperCase()}.`
        }
        this.loading = false;
      },
      error: () => {
        this.metadataError = `Nepodařilo se načíst ${type} pro PID ${pid}.`;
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
