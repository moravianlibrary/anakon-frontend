import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { ActiveFilter } from '../../../models/kramerius-active-filter.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusResultComponent } from '../kramerius-result/kramerius-result.component';


@Component({
  selector: 'app-kramerius-results',
  templateUrl: './kramerius-results.component.html',
  styleUrls: ['./kramerius-results.component.scss']
})
export class KrameriusResultsComponent {

  @ViewChild('krameriusResultComponent', { static: false }) krameriusResultComponent: KrameriusResultComponent;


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


  onBackToSearch() {
    this.krameriusService.visibleView = 'search';
  }

  onBackToAgg() {
    this.krameriusService.visibleView = 'aggs';
  }

  onChangeResultsPage(index: number) {
    this.krameriusService.onPageChanged(index);
  }

  onOpenKrameriusModal(index: number, event: any): void {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A') {
      return;
    }
    this.krameriusService.changeCurrentRecordByIndex(index);
    this.krameriusResultComponent.openModal();
    this.modalOpen = true;
  }


  onCloseKrameriusModal() {
    this.modalOpen = false;
    this.krameriusService.currentRecordPid = '';
  }

  onChangeResult(newIndex: number) {
    this.krameriusService.changeCurrentRecordByIndex(newIndex);
  }

  onChangeItemsPerPage(value: string) {
    const count = Number(value.replace(/\s+/g, ''));
    this.krameriusService.itemsPerPage = count;
    this.krameriusService.page = 1;
    this.krameriusService.tableRecordsLoading = true;
    let filters: ActiveFilter[] = [];

    if (this.krameriusService.recordsTableAdditionalFilter !== undefined && this.krameriusService.recordsTableAdditionalFilter.filterName !== 'Celkem') {
      filters = [...this.krameriusService.activeFilters, this.krameriusService.recordsTableAdditionalFilter];
    }
    else {
      filters = [...this.krameriusService.activeFilters];
    }

    let formattedFilters = filters.map(filter => `${filter.filterName}:${filter.filterValue}`).concat(this.krameriusService.activeCustomFilters);

    this.krameriusService.searchTableRecords(this.krameriusService.selectedLibrary.url, formattedFilters).subscribe({
      next: (response: any) => {
        this.krameriusService.solrDataForTable = response.docs.map((doc: any) => {
          const baseUrl = `https://dk.kramerius.org/${this.krameriusService.selectedLibrary.code}/`;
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

  onSortClick(sortingColumn: string) {
    if (this.krameriusService.recordsTableSortingColumn === sortingColumn) {
      this.krameriusService.sortOrder = this.krameriusService.sortOrder === 'asc' ? 'desc' : 'asc';
    }

    else {
      this.krameriusService.recordsTableSortingColumn = sortingColumn;
      this.krameriusService.sortOrder = 'desc';
    }

    this.krameriusService.startSearchTableRecords();
  }

  private escapeCSV(value: any): string {
    const str = String(value ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  }

  onDownloadTableAsCSV() {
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