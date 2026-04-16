import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { KrameriusSearchService } from '../../services/kramerius-search.service';
import { KrameriusLibrary } from '../../models/kramerius-library.model';
import { DropdownService } from '../../services/dropdown.service';
import { ApiKrameriusService } from '../../services/kramerius-api.service';
import { ActivatedRoute, Router } from '@angular/router';
import { KrameriusTranslateService } from '../../services/kramerius-translate.service';
import { KrameriusQuery } from '../../models/kramerius-query.model';
import { SavedQueriesFacade } from '../../services/saved-queries-facade.service';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-kramerius',
  templateUrl: './kramerius.component.html',
  styleUrls: ['./kramerius.component.scss']
})
export class KrameriusComponent implements OnInit {

  showLibrariesDialog = false;
  libraryDialogSelectedLibrariesCopy: KrameriusLibrary[] = [];
  librariesDialogFilterInput = '';
  filteredLibraries: KrameriusLibrary[] = [];
  @ViewChild('libraryFilterInput') libraryFilterInputElement!: ElementRef<HTMLInputElement>;

  @ViewChild('saveQueryInput')
  set saveQueryInput(el: ElementRef<HTMLInputElement> | undefined) {
    if (el) {
      if (this.krameriusService.activeSavedQueryLabel) {
        this.queryName = this.krameriusService.activeSavedQueryLabel;
      }

      setTimeout(() => {
        el.nativeElement.focus();
        el.nativeElement.select();
      }, 0);
    }
  }

  snackBarVisible = false;
  snackBarMessage = '';

  queryName = '';

  trackLib = (_: number, lib: KrameriusLibrary) => lib.code;

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService,
    public apiKramerius: ApiKrameriusService,
    public krTranslate: KrameriusTranslateService,
    private route: ActivatedRoute,
    private router: Router,
    private savedQueriesFacade: SavedQueriesFacade,
    public translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.krameriusService.allLibrariesLoaded$.subscribe(() => {
      this.krameriusService.structuredLibraries =
        this.krTranslate.convertLibrariesToDropdownGroups(this.krameriusService.allLoadedLibraries);
      this.krameriusService.initSelectedLibrariesFallback();
    });

    this.translate.onLangChange.subscribe(() => {
      this.krameriusService.structuredLibraries =
        this.krTranslate.convertLibrariesToDropdownGroups(this.krameriusService.allLoadedLibraries);

      if (this.showLibrariesDialog) {
        this.filterLibrariesInLibraryDialog(this.librariesDialogFilterInput);
      }
    });


    this.krameriusService.structuredLibraries =
      this.krTranslate.convertLibrariesToDropdownGroups(this.krameriusService.allLoadedLibraries);

    this.krameriusService.ruleKeyItems = this.krTranslate.getRuleKeyDropdownItems();

    this.krameriusService.ruleKeyAggItems = [
      {
        code: this.krameriusService.krameriusIndexesName,
        iconLeft: '',
        translate: false
      },
      ...this.krTranslate.getRuleKeyDropdownItemsAgg()
    ];

    this.krameriusService.ruleKeyAggItemsWithoutKramerius =
      this.krTranslate.getRuleKeyDropdownItemsAgg();

    const keep = (t: string = '') =>
      !/\(\s*OD\s*-\s*DO\s*\)/i.test(t)
      && t.trim().toLowerCase() !== 'datum'
      && t.trim().toLowerCase() !== 'obsahuje souřadnice';

    this.krameriusService.ruleKeyAddColumnItems =
      (this.krameriusService.ruleKeyItems || [])
        .filter(it => keep(it.code || ''));

    this.route.url.subscribe(segments => {
      const path = segments.map(s => s.path).join('/');
      if (path.endsWith('aggregations')) this.krameriusService.setVisibleView('aggs-multi');
      else if (path.endsWith('results')) this.krameriusService.setVisibleView('records');
      else this.krameriusService.setVisibleView('search');
    });

    this.krameriusService.libraryDialogOpenSubject.subscribe(() => this.openLibrariesDialog());

    this.krameriusService.loadAllLibraries().subscribe(libraries => {
      this.krameriusService.allLoadedLibraries = KrameriusLibrary.fromJsonArray(libraries);
      this.krameriusService.allLibrariesLoadedSubject.next();
    });
  }


  selectAll(event: Event) {
    (event.target as HTMLInputElement).select();
  }

  queryNameFilled() {
    return this.queryName.trim().length > 0;
  }

  closeSnackBar() {
    this.snackBarVisible = false;
    this.snackBarMessage = '';
  }

  saveQueryAsNew() {
    const label = this.queryName.trim();
    if (!label) {
      this.snackBarMessage = this.translate.instant('kramerius.save_query.error_no_name');
      this.snackBarVisible = true;
      return;
    }

    const copy = this.krameriusService.deepCopyQuery(this.krameriusService.queryForSaving);

    this.savedQueriesFacade.save<KrameriusQuery>(label, 'kramerius', copy).subscribe({
      next: (savedItem) => {
        this.krameriusService.showSaveQueryDialog = false;
        this.queryName = '';

        if (savedItem) {
          this.krameriusService.activeSavedQueryId = savedItem.id;
          this.krameriusService.activeSavedQueryLabel = savedItem.label;

          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { saved: savedItem.id },
            queryParamsHandling: 'merge'
          });
        }

        this.snackBarVisible = true;
        this.snackBarMessage = this.translate.instant('kramerius.save_query.saved_as', { label });
        setTimeout(() => this.closeSnackBar(), 2000);
      },
      error: err => {
        console.error('Chyba při ukládání dotazu', err);
        alert(this.translate.instant('kramerius.save_query.save_failed'));
      }
    });
  }

  updateExistingQuery() {
    const label = this.queryName.trim();
    const id = this.krameriusService.activeSavedQueryId;
    if (!label || !id) return;

    const copy = this.krameriusService.deepCopyQuery(this.krameriusService.queryForSaving);

    this.savedQueriesFacade.update<KrameriusQuery>(id, label, 'kramerius', copy).subscribe({
      next: (updatedItem) => {
        this.krameriusService.showSaveQueryDialog = false;
        this.queryName = '';

        if (updatedItem) {
          this.krameriusService.activeSavedQueryLabel = updatedItem.label;
        }

        this.snackBarVisible = true;
        this.snackBarMessage = `Změny v dotazu "${label}" byly uloženy.`;
        setTimeout(() => this.closeSnackBar(), 2000);
      },
      error: err => {
        console.error('Chyba při aktualizaci dotazu', err);
        alert('Chyba při ukládání změn.');
      }
    });
  }


  closeAnyDialog() {
    this.showLibrariesDialog = false;
    this.krameriusService.showSaveQueryDialog = false;
    this.queryName = '';
  }


  isSelectedLibrary(library: KrameriusLibrary) {
    return this.libraryDialogSelectedLibrariesCopy.some(l => library.code === l.code);
  }

  toggleDialogLibrary(library: KrameriusLibrary) {
    const idx = this.libraryDialogSelectedLibrariesCopy.findIndex(l => l.code === library.code);
    if (idx === -1) this.libraryDialogSelectedLibrariesCopy.push(library);
    else this.libraryDialogSelectedLibrariesCopy.splice(idx, 1);
  }

  onLibraryDialogInputChange(event: Event) {
    const input = (event.target as HTMLInputElement).value;
    this.filterLibrariesInLibraryDialog(input);
  }

  filterLibrariesInLibraryDialog(input: string) {
    const q = this.norm(input);

    this.filteredLibraries = this.krameriusService.allLoadedLibraries
      .filter(l => {
        const display = this.norm(this.getLibraryDisplayName(l));
        const nameCs = this.norm(l.name);
        const nameEn = this.norm(l.nameEn);
        const sigla = this.norm(l.sigla);
        const code = this.norm(l.code);

        return (
          display.includes(q) ||
          nameCs.includes(q) ||
          nameEn.includes(q) ||
          sigla.includes(q) ||
          code.includes(q)
        );
      })
      .sort((a, b) =>
        this.getLibraryDisplayName(a).localeCompare(this.getLibraryDisplayName(b), 'cs', { sensitivity: 'base' })
      );
  }


  private isEnglishUi(): boolean {
    const lang = (this.translate.currentLang || '').toLowerCase();
    return lang.startsWith('en');
  }

  getLibraryDisplayName(lib: KrameriusLibrary): string {
    return this.isEnglishUi()
      ? (lib.nameEn || lib.name || '')
      : (lib.name || lib.nameEn || '');
  }

  private norm(s: string): string {
    return (s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }



  dialogLibraryToggleAllClicked(): void {
    if (this.krameriusService.allDialogLibrariesSelected) {
      this.libraryDialogSelectedLibrariesCopy = [];
      this.krameriusService.allDialogLibrariesSelected = false;
    } else {
      this.libraryDialogSelectedLibrariesCopy = [...this.krameriusService.allLoadedLibraries];
      this.krameriusService.allDialogLibrariesSelected = true;
    }
  }

  openLibrariesDialog() {
    this.libraryDialogSelectedLibrariesCopy = [...this.krameriusService.selectedLibrariesData];
    this.filteredLibraries = [...this.krameriusService.allLoadedLibraries]
      .sort((a, b) => (a.name || '').toLowerCase().localeCompare((b.name || '').toLowerCase()));
    this.librariesDialogFilterInput = '';
    this.showLibrariesDialog = true;

    setTimeout(() => this.libraryFilterInputElement?.nativeElement.focus(), 0);
  }

  onSaveLibraryDialogSelection(): void {
    this.krameriusService.saveLibraryDialogSelection(this.libraryDialogSelectedLibrariesCopy);
    this.closeAnyDialog();
    if (this.krameriusService.visibleView !== 'search') {
      this.krameriusService.searchQuery();
    }
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const el = event.target as HTMLElement;
    if (el.classList.contains('dialog-background') || el.classList.contains('dialog-background-library')) {
      this.closeAnyDialog();
    }
  }

  @HostListener('document:keydown.enter', ['$event'])
  onEnterKey(event: Event) {
    this.dropdownService.isAnyDropdownOpen()
    if (this.krameriusService.showSaveQueryDialog) {
      if (!this.queryNameFilled()) return;

      if (this.krameriusService.activeSavedQueryId) {
        this.updateExistingQuery();
      } else {
        this.saveQueryAsNew();
      }
    }
  }
}
