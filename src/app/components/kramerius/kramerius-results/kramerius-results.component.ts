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

  modalOpen = false;

  itemsPerPageList = [
    '10',
    '50',
    '100',
    '200',
    '500',
    '1000',
    '20000'
  ];

  constructor(public krameriusService: KrameriusSearchService) { }

  ngOnInit(): void {
    this.chosenLibraryUrl = this.krameriusService.chosenLibrary.url;
    this.additionalFilter = this.krameriusService.recordsTableAdditionalFilter;
    this.activeFilters = this.krameriusService.activeFilters;

  }

  onPageChangedClicked(index: number) {
    this.krameriusService.onPageChanged(index);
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
    this.krameriusService.currentRecordPid = '';
  }

  onPageChange(newIndex: number) {
    this.krameriusService.changeCurrentRecordByIndex(newIndex);
  }

  changeItemsPerPageClicked(value: string) {
    const count = Number(value.replace(/\s+/g, ''));
    this.krameriusService.itemsPerPage = count;
    this.krameriusService.tableRecordsLoading = true;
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

        this.krameriusService.tableRecordsLoading = false;
      },
      error: () => {
        console.error('Chyba při načítání výsledků.');
        this.krameriusService.tableRecordsLoading = false;
      }
    });
  }

  private escapeCSV(value: any): string {
    const str = String(value ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  }

  onSortClick(sortingColumn: string) {
    console.log('clicked');

    if (this.krameriusService.recordsTableSortingColumn === sortingColumn) {
      this.krameriusService.sortOrder = this.krameriusService.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.krameriusService.recordsTableSortingColumn = sortingColumn;
      this.krameriusService.sortOrder = 'desc';
    }
    this.krameriusService.startSearchTableRecords();
  }


  downloadTableAsCSV() {
    const rows: string[] = [];

    rows.push(this.krameriusService.recordsTableColumns.join(','));

    this.krameriusService.solrDataForTable.forEach(result => {
      const row = [
        this.escapeCSV(result.pid),
        this.escapeCSV(result.rootTitle),
        this.escapeCSV(result.titleSearch),
        this.escapeCSV(result.dateStr),
        this.escapeCSV(result.model),
        this.escapeCSV(result.url)
      ];

      rows.push(row.join(','));
    });

    const csvContent = rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'kramerius-results.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

}