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

    if (!this.auth.hasMarcAllRight()) {
      const allowedLibsUpper = this.auth.getMarcAllowedLibraries();
      const allowedLibs = new Set(allowedLibsUpper.map(x => (x || '').toLowerCase()));

      this.marcSearchService.libraries = this.marcSearchService.libraries
        .filter(l => allowedLibs.has((l || '').toLowerCase()));
    }

    const currentLib = (this.marcSearchService.query.library || '').toLowerCase();
    const chosenLib = this.marcSearchService.libraries.includes(currentLib)
      ? currentLib
      : (this.marcSearchService.libraries[0] ?? '');

    if (!chosenLib) {
      this.marcSearchService.query.library = '';
      this.marcSearchService.bases = [];
      this.marcSearchService.query.base = this.marcSearchService.ALL_BASE_CODE;
      return;
    }

    this.marcSearchService.changeLibrary(chosenLib);

    const libUpper = chosenLib.toUpperCase();
    const allowedBasesUpper = this.auth.getMarcAllowedBasesForLibrary(libUpper);

    if (!allowedBasesUpper.length) {
      return;
    }

    const isAllForLibrary =
      this.auth.hasMarcAllRight()
      || this.auth.hasMarcLibraryAllRight(libUpper)
      || (allowedBasesUpper.length === 1 && (allowedBasesUpper[0] || '').toUpperCase() === 'ALL');

    if (!isAllForLibrary) {
      const allowedSet = new Set(allowedBasesUpper.map(b => (b || '').toUpperCase()));
      this.marcSearchService.bases = this.marcSearchService.bases
        .filter(b => allowedSet.has((b.code || '').toUpperCase()));
    }

    const currentBase = (this.marcSearchService.query.base || '').toUpperCase();
    const valid = this.marcSearchService.bases.find(b => (b.code || '').toUpperCase() === currentBase)
      ?? this.marcSearchService.bases[0];

    if (valid) {
      this.marcSearchService.changeBase(valid.code);
    }
  }


  ngOnDestroy(): void {
    this.marcSearchService.resetData();
  }
}
