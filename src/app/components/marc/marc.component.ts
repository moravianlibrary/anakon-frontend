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
    if (this.auth.hasMarcAllRight()) return;
    if (!this.auth.hasMarcScopedRights()) return;

    const allowedLibsUpper = this.auth.getMarcAllowedLibraries();
    const allowedLibSet = new Set(allowedLibsUpper.map(x => (x || '').toUpperCase()));

    const filteredMap: Record<string, string[]> = {};

    for (const [lib, bases] of Object.entries(this.marcSearchService.librariesWithBases || {})) {
      const libUpper = (lib || '').toUpperCase();
      if (!allowedLibSet.has(libUpper)) continue;

      const allowedBasesUpper = this.auth.getMarcAllowedBasesForLibrary(libUpper);

      if (!allowedBasesUpper?.length) {
        filteredMap[lib] = (bases || []);
        continue;
      }

      const allowedBaseSet = new Set(allowedBasesUpper.map(b => (b || '').toUpperCase()));
      filteredMap[lib] = (bases || []).filter(b => allowedBaseSet.has((b || '').toUpperCase()));
    }

    this.marcSearchService.librariesWithBases = filteredMap;

    this.marcSearchService.libraries = Object.keys(filteredMap)
      .sort((a, b) => a.localeCompare(b, 'cs', { sensitivity: 'base' }));

    const currentLib = (this.marcSearchService.query.library || '').toUpperCase();
    const chosenLib = this.marcSearchService.libraries.includes(currentLib)
      ? currentLib
      : (this.marcSearchService.libraries[0] ?? '');

    if (!chosenLib) return;

    this.marcSearchService.changeLibrary(chosenLib);

    const currentCode = (this.marcSearchService.query.bases?.[0] ?? '').toUpperCase();
    const hasCurrent = this.marcSearchService.bases.some(b => (b.code || '').toUpperCase() === currentCode);

    if (!hasCurrent) {
      const fallback = this.marcSearchService.bases[0]?.code ?? '';
      this.marcSearchService.query.bases = fallback ? [fallback] : [];
    }
  }

  ngOnDestroy(): void {
    this.marcSearchService.resetData();
  }
}
