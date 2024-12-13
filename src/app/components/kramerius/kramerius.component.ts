import { Component, OnInit } from '@angular/core';
import { KrameriusSearchService } from '../../services/kramerius-search.service';

@Component({
  selector: 'app-kramerius',
  templateUrl: './kramerius.component.html',
  styleUrls: ['./kramerius.component.scss']
})
export class KrameriusComponent implements OnInit {


  versionToFilter = '7.0.39';

  rootModelFilterItems: string[] = [];
  modelFilterItems: string[] = [];
  licenceFilterItems: string[] = [];

  customFilterInput: string = '';
  userFilters: string[] = [];

  constructor(public krameriusService: KrameriusSearchService) { }

  ngOnInit(): void {
    this.krameriusService.getLibraries().subscribe((data) => {
      this.krameriusService.libraries = data.map((library) => ({
        ...library,
        pageCount: null,
        aggregations: {},
        loading: true,
      }));

      this.krameriusService.libraries.forEach((library) => this.loadLibraryData(library));
      this.krameriusService.libraries.forEach((library) => this.loadLibraryFilters(library));

    });

  }


  loadLibraryFilters(library: any): void {
    this.krameriusService.getFilters(library.url).subscribe((filters) => {
      library.filters = filters;
      library.loadingFilters = false;

      this.updateFilterItems(filters);
    });
  }

  loadLibraryData(library: any): void {
    const filters = {
      'root.model': this.krameriusService.fRootModels,
      'model': this.krameriusService.fModels,
      'licenses': this.krameriusService.fLicenses,
    };

    this.krameriusService.searchLibrary(library.url, filters, this.krameriusService.additionalFilters).subscribe((result) => {
      library.pageCount = result.totalCount;
      library.aggregations = result.aggregations;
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

  rootModelMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter(filter, this.krameriusService.fRootModels);
  }

  modelMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter(filter, this.krameriusService.fModels);
  }

  licenseMenuItemClicked(filter: string) {
    this.krameriusService.toggleFilter(filter, this.krameriusService.fLicenses);
  }

  onDateRangeChanged(event: { from: number | null; to: number | null; }) {
    this.krameriusService.dateRangeChanged(event)
  }

  addColumnsClicked(filterName: string): void {
    let filterValues: string[] = [];
    switch (filterName) {
      case 'root.model':
        filterValues = this.rootModelFilterItems;
        break;
      case 'model':
        filterValues = this.modelFilterItems;
        break;
      case 'licence':
        filterName = 'licenses';
        filterValues = this.licenceFilterItems;
        break;
      case 'globální licence':
        filterName = 'licenses';
        filterValues = ['dnnto', 'onsite', 'public'];
        break;
      default:
        console.error(`Unknown filter name: ${filterName}`);
        return;
    }
    this.krameriusService.addColumns(filterName, filterValues);
  }

  addCustomFilter(): void {
    if (this.customFilterInput.trim()) {
      this.userFilters.push(this.customFilterInput.trim());
      this.krameriusService.addUserFilter(this.customFilterInput.trim());
      this.customFilterInput = '';
    }
  }

  removeCustomFilter(index: number): void {
    const removedFilter = this.userFilters.splice(index, 1)[0];
    this.krameriusService.removeUserFilter(removedFilter);
  }

  removeColumnClicked(column: string): void {
    Object.keys(this.krameriusService.additionalFilters).forEach((key) => {
      const index = this.krameriusService.additionalFilters[key].indexOf(column);

      if (index > -1) {
        this.krameriusService.additionalFilters[key].splice(index, 1);
      }
    });
  }


}
