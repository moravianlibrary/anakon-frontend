import { Component, OnInit } from '@angular/core';
import { KrameriusSearchService } from '../../services/kramerius-search.service';

@Component({
  selector: 'app-kramerius',
  templateUrl: './kramerius.component.html',
  styleUrls: ['./kramerius.component.scss']
})
export class KrameriusComponent implements OnInit {

  libraries: any[] = [];
  versionToFilter = '7.0.39';

  rootModelFilterItems: string[] = [];
  modelFilterItems: string[] = [];
  licenceFilterItems: string[] = [];

  constructor(private krameriusService: KrameriusSearchService) { }

  ngOnInit(): void {
    this.krameriusService.getLibraries().subscribe((data) => {
      this.libraries = data.map((library) => ({
        ...library,
        pageCount: null,
        loading: true,
      }));

      this.libraries.forEach((library) => this.loadLibraryData(library));
      this.libraries.forEach((library) => this.loadLibraryFilters(library));

    });
  }


  loadLibraryFilters(library: any): void {
    this.krameriusService.getFilters(library.url).subscribe((filters) => {
      library.filters = filters;
      library.loadingFilters = false;

      this.updateFilterItems(filters);
    });
  }

  loadLibraryData(library: any) {
    const filters = {
      q: '*:*',
      fq: '*:*'
    };

    this.krameriusService.search(library.url, filters).subscribe((count) => {
      library.pageCount = count;
      library.loading = false;
    });
  }

  updateFilterItems(filters: any): void {
    const rootModels = filters['rootModel'] || [];
    const models = filters['model'] || [];
    const licenses = filters['licenses'] || [];

    this.rootModelFilterItems = Array.from(new Set([...this.rootModelFilterItems, ...rootModels]));
    this.modelFilterItems = Array.from(new Set([...this.modelFilterItems, ...models]));
    this.licenceFilterItems = Array.from(new Set([...this.licenceFilterItems, ...licenses]));
  }

  rootModelMenuItemClicked(event: string) {
  }

  modelMenuItemClicked(event: string) {
  }

  licenceMenuItemClicked(event: string) {
  }
}
