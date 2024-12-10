import { Component, OnInit } from '@angular/core';
import { KrameriusSearchService } from '../../services/kramerius-search.service';

@Component({
  selector: 'app-kramerius',
  templateUrl: './kramerius.component.html',
  styleUrl: './kramerius.component.scss'
})
export class KrameriusComponent implements OnInit {

  libraries: any[] = [];
  versionToFilter = '7.0.39';

  rootModelFilterItems: string[] = [
    'periodical',
    'monograph',
    'sheetmusic'
  ];
  modelFilterItems: string[] = [
    'page'
  ];
  licenceFilterItems: string[] = [
    'dnnt'
  ];

  constructor(private krameriusService: KrameriusSearchService) { }

  ngOnInit(): void {
    this.krameriusService.getLibrariesWithPageCounts().subscribe((data) => {
      this.libraries = data;
    });
  }

  rootModelMenuItemClicked(event: string) {

  }
  modelMenuItemClicked(event: string) {

  }

  licenceMenuItemClicked(event: string) {

  }

}
