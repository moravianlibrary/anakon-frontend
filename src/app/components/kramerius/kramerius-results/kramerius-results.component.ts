import { Component, Input, OnInit } from '@angular/core';
import { ActiveFilter } from '../../../models/kramerius-active-filter.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';


@Component({
  selector: 'app-kramerius-results',
  templateUrl: './kramerius-results.component.html',
  styleUrls: ['./kramerius-results.component.scss']
})
export class KrameriusResultsComponent implements OnInit {
  libraryUrl!: string;
  additionalFilter!: ActiveFilter;
  activeFilters: ActiveFilter[] = [];

  results: any[] = [];
  loading: boolean = false;

  constructor(public krameriusService: KrameriusSearchService) { }

  ngOnInit(): void {
    this.krameriusService.showLibraryResults$.subscribe(() => {
      this.libraryUrl = this.krameriusService.resultsLibrary.url;
      this.additionalFilter = this.krameriusService.resultsAdditionalFilter;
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

    const formattedFilters = filters.map(filter => `${filter.filterName}:${filter.filterValue}`);

    this.krameriusService.searchLibraryResults(this.libraryUrl, formattedFilters).subscribe({
      next: (response: any) => {
        this.results = response.docs.map((doc: any) => {
          const baseUrl = `https://dk.kramerius.org/${this.krameriusService.resultsLibrary.code}/`;
          const url =
            doc.model === 'page'
              ? `${baseUrl}view/${doc['root.pid']}?page=${doc['pid']}`
              : `${baseUrl}uuid/${doc['root.pid']}`;

          return {
            pid: doc.pid,
            rootTitle: doc['root.title'],
            titleSearch: doc['title.search'],
            dateStr: doc['date.str'],
            model: doc.model,
            url
          };
        });

        this.loading = false;
      },
      error: () => {
        console.error('Chyba při načítání výsledků.');
        this.loading = false;
      }
    });

  }
}