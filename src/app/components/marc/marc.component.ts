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
    this.marcSearchService.loadLibrariesWithBases();
    this.marcSearchService.setVisibleView('search');
    this.marcSearchService.showCodes = LocalStorage.getBoolProperty('showCodes');

    this.marcSearchService.librariesWithBasesLoaded$.subscribe(() => {
      this.applyMarcRights();
    });
  }

  private applyMarcRights(): void {
    if (!this.auth.hasMarcScopedRights()) {
      return;
    }

    const allowedLibsUpper = this.auth.getMarcAllowedLibraries();
    const allowedLibs = allowedLibsUpper.map(x => x.toLowerCase());

    this.marcSearchService.libraries = this.marcSearchService.libraries
      .filter(l => allowedLibs.includes((l || '').toLowerCase()));

    const currentLib = (this.marcSearchService.query.library || '').toLowerCase();
    const chosenLib = this.marcSearchService.libraries.includes(currentLib)
      ? currentLib
      : (this.marcSearchService.libraries[0] ?? '');

    if (chosenLib) {
      this.marcSearchService.query.library = chosenLib;
    }

    const libUpper = (chosenLib || '').toUpperCase();
    const allowedBasesUpper = this.auth.getMarcAllowedBasesForLibrary(libUpper); // např. ["MZK01"]

    if (!allowedBasesUpper.length) {
      this.marcSearchService.changeLibrary(chosenLib);
      return;
    }

    this.marcSearchService.changeLibrary(chosenLib);

    const allowedSet = new Set(allowedBasesUpper.map(b => (b || '').toUpperCase()));
    const filtered = this.marcSearchService.bases.filter(b => allowedSet.has((b.code || '').toUpperCase()));

    this.marcSearchService.bases = filtered;

    const currentBase = (this.marcSearchService.query.base || '').toUpperCase();
    const base = filtered.some(b => (b.code || '').toUpperCase() === currentBase)
      ? currentBase
      : (filtered[0]?.code ?? '');

    if (base) {
      this.marcSearchService.changeBase(base);
    }
  }




  ngOnDestroy(): void {
    this.marcSearchService.resetData();
  }
}
