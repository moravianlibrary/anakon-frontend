import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { ActiveFilter } from '../../../models/kramerius-active-filter.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusResultComponent } from '../kramerius-result/kramerius-result.component';


@Component({
  selector: 'app-kramerius-results',
  templateUrl: './kramerius-results.component.html',
  styleUrls: ['./kramerius-results.component.scss']
})
export class KrameriusResultsComponent implements OnInit {

  @ViewChild('krameriusResultComponent', { static: false }) krameriusResultComponent: KrameriusResultComponent;

  chosenLibraryUrl!: string;
  additionalFilter!: ActiveFilter;
  activeFilters: ActiveFilter[] = [];

  loading: boolean = false;

  modalOpen = false;

  constructor(public krameriusService: KrameriusSearchService) { }

  ngOnInit(): void {
    this.krameriusService.showRecordsTable$.subscribe(() => {
      this.chosenLibraryUrl = this.krameriusService.chosenLibrary.url;
      this.additionalFilter = this.krameriusService.recordsTableAdditionalFilter;
      this.activeFilters = this.krameriusService.activeFilters;
      this.loadResults();
    });
  }

  loadResults(): void {

    this.loading = true;
    let filters: ActiveFilter[] = [];

    if (this.additionalFilter.filterName !== 'Celkem') {
      filters = [...this.activeFilters, this.additionalFilter];
    }
    else {
      filters = [...this.activeFilters];
    }

    let formattedFilters = filters.map(filter => `${filter.filterName}:${filter.filterValue}`).concat(this.krameriusService.activeCustomFilters);

    this.krameriusService.searchTableRecords(this.chosenLibraryUrl, formattedFilters).subscribe({
      next: (response: any) => {
        this.krameriusService.solrDataForTable = response.docs.map((doc: any) => {
          const baseUrl = `https://dk.kramerius.org/${this.krameriusService.chosenLibrary.code}/`;
          const url = `${baseUrl}uuid/${doc['pid']}`;

          return {
            pid: doc.pid,
            rootTitle: doc['root.title'],
            titleSearch: doc['title.search'],
            dateStr: doc['date.str'],
            model: doc.model,
            url,
            doc
          };
        });

        this.krameriusService.solrResults = response.docs;

        this.loading = false;
      },
      error: () => {
        console.error('Chyba při načítání výsledků.');
        this.loading = false;
      }
    });
  }

  openKrameriusModal(index: number, event: any): void {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A') {
      return;
    }
    this.krameriusService.changeCurrentRecordByIndex(index);
    this.krameriusResultComponent.openModal();
    this.modalOpen = true;
  }


  closeKrameriusModal() {
    this.modalOpen = false;
  }

  onPageChange(newIndex: number) {
    this.krameriusService.changeCurrentRecordByIndex(newIndex);
  }
}