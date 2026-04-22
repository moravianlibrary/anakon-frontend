import { Component, OnInit, OnDestroy } from '@angular/core';
import { MarcSearchService } from '../../services/marc-search.service';
import { LocalStorage } from '../../utils/local-storage.service';

@Component({
  selector: 'app-marc',
  templateUrl: './marc.component.html',
  styleUrl: './marc.component.scss'
})
export class MarcComponent implements OnInit, OnDestroy {

  constructor(public marcSearchService: MarcSearchService) { }

  ngOnInit(): void {
    this.marcSearchService.loadLibrariesWithBases();

    this.marcSearchService.setVisibleView('search');

    this.marcSearchService.showCodes = LocalStorage.getBoolProperty('showCodes');
  }


  ngOnDestroy(): void {
    this.marcSearchService.resetData();
  }
}
