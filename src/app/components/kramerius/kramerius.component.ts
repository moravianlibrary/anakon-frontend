import { Component, ElementRef, HostListener, OnInit, Query, ViewChild } from '@angular/core';
import { KrameriusSearchService } from '../../services/kramerius-search.service';
import { LocalStorage } from '../../utils/local-storage.service';
import { KrameriusLibrary } from '../../models/kramerius-library.model';
import { DropdownService } from '../../services/dropdown.service';
import { ApiKrameriusService } from '../../services/api-kramerius.service';
import { ActivatedRoute } from '@angular/router';
import { KrameriusTranslateService } from '../../services/kramerius-translate.service';
import { StructuredDropdownGroup } from '../../models/structured-dropdown-group.model';
import { ApiService } from '../../services/api.service';


@Component({
  selector: 'app-kramerius',
  templateUrl: './kramerius.component.html',
  styleUrls: ['./kramerius.component.scss']
})
export class KrameriusComponent implements OnInit {

  showLibrariesDialog: boolean = false;
  libraryDialogSelectedLibrariesCopy: any[] = [];
  librariesDialogFilterInput: string = '';
  filteredLibraries: KrameriusLibrary[] = [];
  @ViewChild('libraryFilterInput') libraryFilterInputElement!: ElementRef<HTMLInputElement>;

  snackBarVisible: boolean = false;
  snackBarMessage = '';

  queryName: string = '';

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService,
    public apiKramerius: ApiKrameriusService,
    public api: ApiService,
    public krTranslate: KrameriusTranslateService,
    private route: ActivatedRoute) { }

  // ngOnInit(): void {

  //   this.krameriusService.getSavedKrameriusQueries().subscribe();
  //   this.krameriusService.allLibrariesLoaded$.subscribe(() => {
  //     this.krameriusService.structuredLibraries = this.convertLibrariesToDropdownGroups(this.krameriusService.allLoadedLibraries);
  //   });

  //   this.krameriusService.structuredLibraries = this.convertLibrariesToDropdownGroups(this.krameriusService.allLoadedLibraries);

  //   this.krameriusService.ruleKeyItems = this.krTranslate.getRuleKeyDropdownItems();

  //   this.krameriusService.ruleKeyAggItems = [
  //     {
  //       groupItems: [{
  //         groupItemTitle: this.krameriusService.krameriusIndexesName,
  //         groupItemCode: '',
  //         iconLeft: ''
  //       }]
  //     },
  //     ...this.krTranslate.getRuleKeyDropdownItemsByTypes(['dropdown', 'text', 'autocompleter'])
  //   ];

  //   this.route.url.subscribe(segments => {
  //     const path = segments.map(s => s.path).join('/');
  //     if (path.endsWith('aggregations')) this.krameriusService.setVisibleView('aggs-multi');
  //     else if (path.endsWith('results')) this.krameriusService.setVisibleView('records');
  //     else this.krameriusService.setVisibleView('search');
  //   });

  //   this.krameriusService.libraryDialogOpenSubject.subscribe(() => {
  //     this.openLibrariesDialog()
  //   })

  //   this.krameriusService.loadAllLibraries().subscribe((libraries) => {
  //     this.krameriusService.allLoadedLibraries = libraries.map(l => ({
  //       ...l, pageCount: null, aggregations: {}, loadingAggs: true,
  //     }));

  //     this.loadSelectedLibrariesFromLS();

  //     // (volitelné) aplikuj odložené kódy z uložené query
  //     const pending = (this.krameriusService as any).pendingLibrariesCodes as string[] | undefined;
  //     if (pending?.length) {
  //       this.krameriusService.selectedLibrariesData =
  //         this.krameriusService.allLoadedLibraries.filter(l => pending.includes(l.code));
  //       // neukládej do LS – je to výběr z uložené query
  //       (this.krameriusService as any).pendingLibrariesCodes = undefined;
  //     }

  //     // const facetName = 'physical_locations.facet';
  //     // this.krameriusService
  //     //   .loadStructuredFacetValues(this.krameriusService.allLoadedLibraries, facetName)
  //     //   .subscribe(values => console.log(`UNIKÁTNÍ ${facetName}:`, values));

  //     // pro nacteni jazyku
  //     // this.krameriusService        // instance stejného servisu
  //     //   .loadUniqueLanguages(this.krameriusService.allLoadedLibraries)
  //     //   .subscribe(list => console.log('LANGS', list));

  //     this.krameriusService.allLibrariesLoadedSubject.next();
  //   });


  //   this.krameriusService.allLibrariesLoaded$.subscribe(() => {
  //     this.krameriusService.allDialogLibrariesSelected = this.krameriusService.selectedLibrariesData.length === this.krameriusService.allLoadedLibraries.length;
  //   });
  // }


  ngOnInit(): void {
    // 1) vždy natáhni uložené dotazy při vstupu na /kramerius
    this.krameriusService.refreshSavedKrameriusQueries().subscribe();

    // 2) po načtení všech knihoven vytvoř structured dropdown a nastav fallback výběr knihoven
    this.krameriusService.allLibrariesLoaded$.subscribe(() => {
      this.krameriusService.structuredLibraries = this.convertLibrariesToDropdownGroups(this.krameriusService.allLoadedLibraries);
      this.krameriusService.initSelectedLibrariesFallback(); // <<< JEN POKUD query neurčuje librariesCodes
    });

    // (původní) inicializace údajů do dropdownů
    this.krameriusService.structuredLibraries = this.convertLibrariesToDropdownGroups(this.krameriusService.allLoadedLibraries);
    this.krameriusService.ruleKeyItems = this.krTranslate.getRuleKeyDropdownItems();
    this.krameriusService.ruleKeyAggItems = [
      { groupItems: [{ groupItemTitle: this.krameriusService.krameriusIndexesName, groupItemCode: '', iconLeft: '' }] },
      ...this.krTranslate.getRuleKeyDropdownItemsByTypes(['dropdown', 'text', 'autocompleter'])
    ];

    this.krameriusService.ruleKeyAggItemsWithoutKramerius = this.krTranslate.getRuleKeyDropdownItemsByTypes(['dropdown', 'text', 'autocompleter']);

    const keep = (t: string = '') =>
      !/\(\s*OD\s*-\s*DO\s*\)/i.test(t) && t.trim().toLowerCase() !== 'datum' && t.trim().toLowerCase() !== 'obsahuje souřadnice';

    this.krameriusService.ruleKeyAddColumnItems = (this.krameriusService.ruleKeyItems || [])
      .map(g => ({
        ...g,
        groupItems: (g.groupItems || []).filter(it => keep(it.groupItemTitle || ''))
      }))
      .filter(g => (g.groupItems?.length ?? 0) > 0);


    this.route.url.subscribe(segments => {
      const path = segments.map(s => s.path).join('/');
      if (path.endsWith('aggregations')) this.krameriusService.setVisibleView('aggs-multi');
      else if (path.endsWith('results')) this.krameriusService.setVisibleView('records');
      else this.krameriusService.setVisibleView('search');
    });

    this.krameriusService.libraryDialogOpenSubject.subscribe(() => this.openLibrariesDialog());

    // načtení knihoven
    this.krameriusService.loadAllLibraries().subscribe(libraries => {
      this.krameriusService.allLoadedLibraries = libraries.map(l => ({
        ...l, pageCount: null, aggregations: {}, loadingAggs: true,
      }));
      this.krameriusService.allLibrariesLoadedSubject.next(); // zůstává
    });
  }


  selectAll(event: any) {
    event.target.select();
  }

  queryNameFilled() {
    return this.queryName.length !== 0;
  }


  closeSnackBar() {
    this.snackBarVisible = false;
    this.snackBarMessage = '';
  }

  saveQuery() {
    const queryName = this.queryName.trim();
    this.queryName = '';
    if (queryName === '') {
      alert('Prosím, zadejte název dotazu.');
      return;
    }

    const copy = this.krameriusService.deepCopyQuery(this.krameriusService.searchedQuery);

    this.api.saveQuery(queryName, 'kramerius', copy).subscribe({
      next: (res) => {
        this.krameriusService.showSaveQueryDialog = false;

        this.krameriusService.addSavedQueryFromServer(res);

        this.snackBarVisible = true;
        this.snackBarMessage = 'Uloženo jako: ' + queryName;

        setTimeout(() => {
          this.snackBarVisible = false;
          this.snackBarMessage = '';
        }, 2000);
      },

      error: err => {
        console.error('Chyba při ukládání dotazu', err);
        alert('Dotaz se nepodařilo uložit. Zkuste to prosím znovu.');
      }
    });
  }

  convertLibrariesToDropdownGroups(libraries: KrameriusLibrary[]): StructuredDropdownGroup[] {
    return [
      {
        groupItems: libraries.map(lib => ({
          groupItemTitle: lib.name,
          groupItemCode: lib.code
        }))
      }
    ];
  }

  loadSelectedLibrariesFromLS(): void {
    const codesFromQuery = this.krameriusService.query?.librariesCodes ?? [];
    if (codesFromQuery.length > 0) {
      this.krameriusService.selectedLibrariesData =
        this.krameriusService.allLoadedLibraries.filter(l => codesFromQuery.includes(l.code));
      this.krameriusService.allDialogLibrariesSelected =
        this.krameriusService.selectedLibrariesData.length === this.krameriusService.allLoadedLibraries.length;
      return;
    }

    const selectedLibraryCodes = LocalStorage.getStringProperty('selectedLibraryCodes');
    if (selectedLibraryCodes) {
      const libraryCodes = selectedLibraryCodes.split(',');
      this.krameriusService.selectedLibrariesData =
        this.krameriusService.allLoadedLibraries.filter(library => libraryCodes.includes(library.code));
      this.krameriusService.query.librariesCodes =
        this.krameriusService.selectedLibrariesData.map(library => library.code);
    } else {
      this.krameriusService.selectedLibrariesData = [...this.krameriusService.allLoadedLibraries];
    }

    this.krameriusService.allDialogLibrariesSelected =
      this.krameriusService.selectedLibrariesData.length === this.krameriusService.allLoadedLibraries.length;
  }



  isSelectedLibrary(library: any) {
    return this.libraryDialogSelectedLibrariesCopy.some((l) => library.code === l.code);
  }

  toggleDialogLibrary(library: any) {
    const index = this.libraryDialogSelectedLibrariesCopy.findIndex((l: any) => l.code === library.code);

    if (index === -1) {
      this.libraryDialogSelectedLibrariesCopy.push(library);
    }
    else {
      this.libraryDialogSelectedLibrariesCopy.splice(index, 1);
    }
  }

  onLibraryDialogInputChange(event: any) {
    let input = event.target.value;
    this.filterLibrariesInLibraryDialog(input);
  }

  filterLibrariesInLibraryDialog(input: string) {
    const lowerInput = input.toLowerCase().trim();

    this.filteredLibraries = this.krameriusService.allLoadedLibraries
      .filter((library) => {
        return (
          library.name?.toLowerCase().includes(lowerInput) ||
          library.sigla?.toLowerCase().includes(lowerInput) ||
          library.code?.toLowerCase().includes(lowerInput)
        );
      })
      .sort((a, b) => {
        const nameA = a.name?.toLowerCase() || '';
        const nameB = b.name?.toLowerCase() || '';
        return nameA.localeCompare(nameB);
      });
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
    this.filteredLibraries = ([...this.krameriusService.allLoadedLibraries]).sort((a, b) => {
      const nameA = a.name?.toLowerCase() || '';
      const nameB = b.name?.toLowerCase() || '';
      return nameA.localeCompare(nameB);
    });
    this.librariesDialogFilterInput = '';
    this.showLibrariesDialog = true;

    setTimeout(() => {
      this.libraryFilterInputElement?.nativeElement.focus();
    }, 0);
  }

  onSaveLibraryDialogSelection(): void {
    this.krameriusService.saveLibraryDialogSelection(this.libraryDialogSelectedLibrariesCopy);

    this.closeAnyDialog();
    if (this.krameriusService.visibleView !== 'search') {
      this.krameriusService.searchQuery();
    }
  }

  closeAnyDialog() {
    this.showLibrariesDialog = false;
    this.krameriusService.showSaveQueryDialog = false;
  }


  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }
  }

}
