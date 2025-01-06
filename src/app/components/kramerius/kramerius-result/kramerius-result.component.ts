import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';

@Component({
  selector: 'app-kramerius-result',
  templateUrl: './kramerius-result.component.html',
  styleUrl: './kramerius-result.component.scss'
})
export class KrameriusResultComponent implements OnChanges {

  currentView: 'solr' | 'mods' = 'mods';
  isVisible: boolean = false;

  snackBarVisible: boolean = false;
  snackBarMessage = '';

  @Input() result: any;
  @Input() index: number;
  @Input() resultsCount: number;
  marcResult: any[] = [];

  @Output() changePageClicked = new EventEmitter<number>();
  @Output() modalClosed = new EventEmitter<any>();

  constructor(public krameriusSearchService: KrameriusSearchService) { }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['result'] && this.result) {
      // this.marcResult = MARCData.fromJsonArray(this.result._source);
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

  switchView(view: 'solr' | 'mods') {
    this.currentView = view;
  }

  navigateRecord(direction: 'previous' | 'next') {
    if (direction === 'previous' && this.index > 0) {
      if (this.index > this.krameriusSearchService.searchFrom()) {
        this.changePageClicked.emit(this.index - 1);
      } else {
        this.krameriusSearchService.onPageChanged(this.krameriusSearchService.page - 1).subscribe(() => {
          this.changePageClicked.emit(this.index - 1);
        })
      }
    } else if (direction === 'next' && this.index < this.resultsCount - 1) {
      if (this.index < this.krameriusSearchService.searchFrom() + this.krameriusSearchService.itemsPerPage - 1) {
        this.changePageClicked.emit(this.index + 1);
      } else {
        this.krameriusSearchService.onPageChanged(this.krameriusSearchService.page + 1).subscribe(() => {
          this.changePageClicked.emit(this.index + 1);
        })
      }

    }
  }

  getCurrentRecord() {
    return this.result;
  }

  setCurrentIndex(index: number) {
    this.index = index;
  }

  getVufindLink() {
    return 'https://vufind.mzk.cz/Record/mzk.' + this.result?._source.base + '-' + this.result?._source.cf_001;
  }

  copyResultId(id: string) {
    if (id) {
      navigator.clipboard.writeText(id).then(
        () => {
          this.snackBarVisible = true;
          this.snackBarMessage = 'Zkopírováno: ' + id;
          setTimeout(() => {
            this.snackBarVisible = false;
            this.snackBarMessage = '';
          }, 2000);
        },
        (err) => {
          this.snackBarVisible = true;
          this.snackBarMessage = 'Nepodařilo se: ' + err;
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
