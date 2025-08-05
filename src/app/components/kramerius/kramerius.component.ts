import { Component, ElementRef, HostListener, OnInit, Query, ViewChild } from '@angular/core';
import { KrameriusSearchService } from '../../services/kramerius-search.service';
import { LocalStorage } from '../../utils/local-storage.service';
import { KrameriusLibrary } from '../../models/kramerius-library.model';
import { DropdownService } from '../../services/dropdown.service';
import { ApiKrameriusService } from '../../services/api-kramerius.service';
import { ActivatedRoute } from '@angular/router';


@Component({
  selector: 'app-kramerius',
  templateUrl: './kramerius.component.html',
  styleUrls: ['./kramerius.component.scss']
})
export class KrameriusComponent implements OnInit {

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService,
    public apiKramerius: ApiKrameriusService,
    private route: ActivatedRoute) { }

  ngOnInit(): void {

    this.route.url.subscribe(segments => {
      const path = segments.map(s => s.path).join('/');
      if (path.endsWith('aggregations')) this.krameriusService.setVisibleView('aggs-multi');
      else if (path.endsWith('results')) this.krameriusService.setVisibleView('records');
      else this.krameriusService.setVisibleView('search');
    });

    this.krameriusService.loadAllLibraries().subscribe((libraries) => {
      this.krameriusService.allLoadedLibraries = libraries.map((library) => ({
        ...library,
        pageCount: null,
        aggregations: {},
        loadingAggs: true,
      }));
      this.loadSelectedLibrariesFromLS();
      this.krameriusService.allLibrariesLoadedSubject.next();

      // const facetName = 'physical_locations.facet';
      // this.krameriusService
      //   .loadStructuredFacetValues(this.krameriusService.allLoadedLibraries, facetName)
      //   .subscribe(values => console.log(`UNIKÁTNÍ ${facetName}:`, values));

      // pro nacteni jazyku
      // this.krameriusService        // instance stejného servisu
      //   .loadUniqueLanguages(this.krameriusService.allLoadedLibraries)
      //   .subscribe(list => console.log('LANGS', list));

    });



  }

  loadSelectedLibrariesFromLS(): void {
    const selectedLibraryCodes = LocalStorage.getStringProperty('selectedLibraryCodes');
    if (selectedLibraryCodes) {
      const libraryCodes = selectedLibraryCodes.split(',');
      this.krameriusService.selectedLibrariesData = this.krameriusService.allLoadedLibraries.filter(library =>
        libraryCodes.includes(library.code)
      );
      this.krameriusService.query.librariesCodes = this.krameriusService.selectedLibrariesData.map(library => library.code);

    } else {
      this.krameriusService.selectedLibrariesData = [...this.krameriusService.allLoadedLibraries];
    }
  }

}
