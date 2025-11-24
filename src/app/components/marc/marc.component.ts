import { Component, OnInit, OnDestroy } from '@angular/core';
import { MarcSearchService } from '../../services/marc-search.service';
import { LocalStorage } from '../../utils/local-storage.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-marc',
  templateUrl: './marc.component.html',
  styleUrl: './marc.component.scss'
})
export class MarcComponent implements OnInit, OnDestroy {

  constructor(public marcSearchService: MarcSearchService, private auth: AuthService) { }

  ngOnInit(): void {

    if (this.auth.isAkm()) {
      this.marcSearchService.changeLibrary('mzk');
      this.marcSearchService.changeBase('MZK01');
    }
    this.marcSearchService.loadLibrariesWithBases();

    this.marcSearchService.setVisibleView('search');

    this.marcSearchService.showCodes = LocalStorage.getBoolProperty('showCodes');
  }


  ngOnDestroy(): void {
    this.marcSearchService.resetData();
  }
}
