import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';

@Component({
  selector: 'app-kramerius-diagnosis',
  templateUrl: './kramerius-diagnosis.component.html',
  styleUrl: './kramerius-diagnosis.component.scss'
})
export class KrameriusDiagnosisComponent implements OnInit {

  allLibrariesSelected: boolean = false;
  librarySelectedLibrariesCopy: any[] = [];
  librariesFilterInput: string = '';
  filteredLibraries: KrameriusLibrary[] = [];
  @ViewChild('libraryFilterInput') libraryFilterInputElement!: ElementRef<HTMLInputElement>;

  diagnosisGroups: DiagnosticGroup[] = [
    {
      code: 'root.model',
      label: 'Typy dokumentu',
      items: [
        { code: 'periodical', label: 'Periodika' },
        { code: 'collection', label: 'Sbírka' },
        { code: 'monograph', label: 'Kniha' },
        { code: 'monographunit', label: 'Kniha' },
        { code: 'map', label: 'Mapa' },
        { code: 'manuscript', label: 'Rukopisy' },
      ]
    },
    {
      code: 'page.type',
      label: 'Typy stran',
      items: [
        { code: 'titlePage', label: 'Titulní strana' },
        { code: 'tableOfContents', label: 'Obsah' },
        { code: 'frontCover', label: 'Přední obálka' },
        { code: 'backCover', label: 'Zadní obálka' },
        { code: 'illustration', label: 'Ilustrace' },
      ]
    }
  ];

  selectedDiagnostics = new Set<string>();

  constructor(public krameriusService: KrameriusSearchService) { }

  ngOnInit() {

    this.krameriusService.allLibrariesLoaded$.subscribe(() => {
      this.librarySelectedLibrariesCopy = [...this.krameriusService.selectedLibrariesData];
      this.filteredLibraries = ([...this.krameriusService.allLoadedLibraries]).sort((a, b) => {
        const nameA = a.name?.toLowerCase() || '';
        const nameB = b.name?.toLowerCase() || '';
        return nameA.localeCompare(nameB);
      });
      this.librariesFilterInput = '';

      setTimeout(() => {
        this.libraryFilterInputElement?.nativeElement.focus();
      }, 0);
    });

    this.krameriusService.loadAllLibraries().subscribe(libraries => {
      this.krameriusService.allLoadedLibraries = libraries.map(l => ({
        ...l, pageCount: null, aggregations: {}, loadingAggs: true,
      }));
      this.krameriusService.allLibrariesLoadedSubject.next(); // zůstává
    });
  }

  private key(groupCode: string, itemCode: string) { return `${groupCode}:${itemCode}`; }

  isItemSelected(groupCode: string, itemCode: string): boolean {
    return this.selectedDiagnostics.has(this.key(groupCode, itemCode));
  }

  toggleItem(groupCode: string, itemCode: string): void {
    const k = this.key(groupCode, itemCode);
    if (this.selectedDiagnostics.has(k)) {
      this.selectedDiagnostics.delete(k);
    } else {
      this.selectedDiagnostics.add(k);
    }
  }

  groupItems(groupCode: string): DiagnosticItem[] {
    return this.diagnosisGroups.find(g => g.code === groupCode)?.items ?? [];
  }

  groupSelectedCount(groupCode: string): number {
    const items = this.groupItems(groupCode);
    let cnt = 0;
    for (const it of items) if (this.selectedDiagnostics.has(this.key(groupCode, it.code))) cnt++;
    return cnt;
  }

  isGroupChecked(groupCode: string): boolean {
    const items = this.groupItems(groupCode);
    if (items.length === 0) return false;
    return items.every(it => this.selectedDiagnostics.has(this.key(groupCode, it.code)));
  }

  isGroupIndeterminate(groupCode: string): boolean {
    const items = this.groupItems(groupCode);
    if (items.length === 0) return false;
    const cnt = this.groupSelectedCount(groupCode);
    return cnt > 0 && cnt < items.length;
  }

  toggleGroup(groupCode: string): void {
    const items = this.groupItems(groupCode);
    if (items.length === 0) return;

    const checkAll = !this.isGroupChecked(groupCode);
    for (const it of items) {
      const k = this.key(groupCode, it.code);
      if (checkAll) this.selectedDiagnostics.add(k);
      else this.selectedDiagnostics.delete(k);
    }
  }

  onStart() {
    const result: Record<string, string[]> = {};
    for (const g of this.diagnosisGroups) {
      result[g.code] = g.items
        .filter((it: any) => this.selectedDiagnostics.has(this.key(g.code, it.code)))
        .map((it: any) => it.code);
    }
    console.log('Selected diagnostics:', result);

    // tady můžeš volat službu, která zahájí diagnostiku s result
    // this.krameriusService.runDiagnosis(this.librarySelectedLibrariesCopy, result).subscribe(...)
  }

  onCancel() {
    this.selectedDiagnostics.clear();
  }

  libraryToggleAllClicked(): void {
    if (this.allLibrariesSelected) {
      this.librarySelectedLibrariesCopy = [];
      this.allLibrariesSelected = false;
    } else {
      this.librarySelectedLibrariesCopy = [...this.krameriusService.allLoadedLibraries];
      this.allLibrariesSelected = true;
    }
  }

  isSelectedLibrary(library: any) {
    return this.librarySelectedLibrariesCopy.some((l) => library.code === l.code);
  }

  toggleLibrary(library: any) {
    const index = this.librarySelectedLibrariesCopy.findIndex((l: any) => l.code === library.code);

    if (index === -1) {
      this.librarySelectedLibrariesCopy.push(library);
    }
    else {
      this.librarySelectedLibrariesCopy.splice(index, 1);
    }
  }

  onLibraryInputChange(event: any) {
    let input = event.target.value;
    this.filterLibrariesInLibrary(input);
  }

  filterLibrariesInLibrary(input: string) {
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
}

type DiagnosticItem = { code: string; label: string };
type DiagnosticGroup = { code: string; label: string; items: DiagnosticItem[] };

