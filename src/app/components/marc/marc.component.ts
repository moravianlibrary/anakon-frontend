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
    if (this.auth.hasMarcAllRight()) {
      return;
    }

    if (!this.auth.hasMarcScopedRights()) {
      return;
    }

    const allowedLibsUpper = this.auth.getMarcAllowedLibraries();
    const allowedSet = new Set(allowedLibsUpper.map(x => (x || '').toUpperCase()));

    this.marcSearchService.libraries = this.marcSearchService.libraries
      .filter(l => allowedSet.has((l || '').toUpperCase()));

    const currentLib = (this.marcSearchService.query.library || '').toUpperCase();
    const chosenLib = this.marcSearchService.libraries.includes(currentLib)
      ? currentLib
      : (this.marcSearchService.libraries[0] ?? '');

    if (!chosenLib) return;

    this.marcSearchService.changeLibrary(chosenLib);

    const allowedBasesUpper = this.auth.getMarcAllowedBasesForLibrary(chosenLib);

    if (!allowedBasesUpper.length) {
      return;
    }

    const allowedBaseSet = new Set(allowedBasesUpper.map(b => (b || '').toUpperCase()));
    this.marcSearchService.bases = this.marcSearchService.bases.filter(b =>
      allowedBaseSet.has((b.code || '').toUpperCase())
    );

    const currentBase = (this.marcSearchService.query.base || '').toUpperCase();
    const base =
      this.marcSearchService.bases.some(b => (b.code || '').toUpperCase() === currentBase)
        ? currentBase
        : (this.marcSearchService.bases[0]?.code ?? '');

    if (base) {
      this.marcSearchService.changeBase(base);
    }
  }



  ngOnDestroy(): void {
    this.marcSearchService.resetData();
  }
}
