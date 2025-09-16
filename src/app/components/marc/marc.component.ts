import { Component, OnInit, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { MarcSearchService } from '../../services/marc-search.service';
import { Subscription } from 'rxjs';
import { LocalStorage } from '../../utils/local-storage.service';

@Component({
  selector: 'app-marc',
  templateUrl: './marc.component.html',
  styleUrl: './marc.component.scss'
})
export class MarcComponent implements OnInit, OnDestroy {

  private savedQuerySubscription: Subscription;

  constructor(
    public marcSearchService: MarcSearchService
  ) { }

  ngOnInit(): void {
    this.marcSearchService.refreshSavedMarcQueries().subscribe();

    this.marcSearchService.loadLibrariesWithBases();

    this.marcSearchService.setVisibleView('search');

    this.savedQuerySubscription = this.marcSearchService.savedQuerySelected.subscribe(
      (query) => this.marcSearchService.processSelectedQuery(query)
    );

    this.marcSearchService.showCodes = LocalStorage.getBoolProperty('showCodes');
  }



  ngOnDestroy(): void {
    this.marcSearchService.resetData();
    this.savedQuerySubscription.unsubscribe();
  }
}
