import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { DiagnosticSelection, KrameriusDiagnosticsService } from '../../../services/kramerius-diagnostics.service';
import { ActivatedRoute, Router } from '@angular/router';
import { LocalStorage } from '../../../utils/local-storage.service';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-kramerius-diagnostics',
  templateUrl: './kramerius-diagnostics.component.html',
  styleUrl: './kramerius-diagnostics.component.scss'
})
export class KrameriusDiagnosticsComponent implements OnInit {

  private readonly LS_LIBS_KEY = 'diagnostics.selectedLibraries';
  private readonly LS_DIAGS_KEY = 'diagnostics.selectedItems';

  allLibrariesSelected = false;
  librarySelectedLibrariesCopy: KrameriusLibrary[] = [];
  librariesFilterInput = '';
  filteredLibraries: KrameriusLibrary[] = [];
  @ViewChild('libraryFilterInput') libraryFilterInputElement!: ElementRef<HTMLInputElement>;

  diagnosticsGroups: DiagnosticGroup[] = [
    {
      code: 'structural_errors',
      label: 'krameriusDiagnostics.groups.structural_errors.label',
      items: [
        {
          code: 'model:"page" AND level:0',
          label: 'krameriusDiagnostics.diagnostics.structural_errors.orphan_pages'
        },
        {
          code: 'model:"track" AND level:0',
          label: 'krameriusDiagnostics.diagnostics.structural_errors.orphan_tracks'
        },
        {
          code: 'model:"periodicalvolume" AND level:0',
          label: 'krameriusDiagnostics.diagnostics.structural_errors.orphan_periodical_volumes'
        },
        {
          code: 'model:"periodicalitem" AND level:0',
          label: 'krameriusDiagnostics.diagnostics.structural_errors.orphan_periodical_items'
        },
        {
          code: 'model:"internalpart" AND level:0',
          label: 'krameriusDiagnostics.diagnostics.structural_errors.orphan_internal_parts'
        },
        {
          code: 'model:"monographunit" AND level:0',
          label: 'krameriusDiagnostics.diagnostics.structural_errors.orphan_monograph_units'
        },
        {
          code: 'model:"periodicalvolume" AND -own_parent.model:periodical',
          label: 'krameriusDiagnostics.diagnostics.structural_errors.mislinked_periodical_volumes'
        },
        {
          code: 'model:"periodicalitem" AND -own_parent.model:periodicalvolume',
          label: 'krameriusDiagnostics.diagnostics.structural_errors.mislinked_periodical_items'
        },
        {
          code: 'model:"page" AND own_parent.model:periodical',
          label: 'krameriusDiagnostics.diagnostics.structural_errors.pages_under_periodical'
        },
        {
          code: 'model:"monograph" AND -level:0 AND -root.model:convolute',
          label: 'krameriusDiagnostics.diagnostics.structural_errors.mislinked_monographs'
        }
      ]
    },
    {
      code: 'licences_errors',
      label: 'krameriusDiagnostics.groups.licences_errors.label',
      items: [
        {
          code: '*:* AND -(licenses.facet:[* TO *])',
          label: 'krameriusDiagnostics.diagnostics.licences_errors.no_license'
        },
        {
          code: 'model:"periodicalvolume" AND date_range_start.year:[0 TO 1914] AND -licenses.facet:"public"',
          label: 'krameriusDiagnostics.diagnostics.licences_errors.periodicals_before_1914_without_public'
        },
        {
          code: 'model:"periodicalvolume" AND date_range_start.year:[1915 TO 1989] AND -licenses.facet:"dnnto"',
          label: 'krameriusDiagnostics.diagnostics.licences_errors.periodicals_1915_1989_without_dnnto'
        },
        {
          code: 'model:"periodicalvolume" AND date_range_start.year:[2015 TO 2025] AND licenses.facet:"dnnto"',
          label: 'krameriusDiagnostics.diagnostics.licences_errors.periodicals_from_2015_with_dnnto'
        },
        {
          code: 'model:"monograph" AND date_range_start.year:[2005 TO 2025] AND licenses.facet:"dnnto"',
          label: 'krameriusDiagnostics.diagnostics.licences_errors.monographs_from_2005_with_dnnto'
        }
      ]
    }
  ];


  selectedDiagnostics = new Set<string>();
  showResults = false;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    public diag: KrameriusDiagnosticsService,
    public krameriusService: KrameriusSearchService,
    public translate: TranslateService
  ) { }

  ngOnInit() {
    this.krameriusService.allLibrariesLoaded$.subscribe(() => {
      this.librarySelectedLibrariesCopy = [...this.krameriusService.selectedLibrariesData];
      this.filteredLibraries = ([...this.krameriusService.allLoadedLibraries]).sort((a, b) =>
        this.getLibraryDisplayName(a).localeCompare(this.getLibraryDisplayName(b), 'cs', { sensitivity: 'base' })
      );

      this.librariesFilterInput = '';

      this.restoreSelectedLibraries();
      this.restoreSelectedDiagnostics();

      setTimeout(() => this.libraryFilterInputElement?.nativeElement.focus(), 0);
    });

    this.translate.onLangChange.subscribe(() => {
      this.filterLibrariesInLibrary(this.librariesFilterInput);
    });


    this.krameriusService.loadAllLibraries().subscribe(libraries => {
      this.krameriusService.allLoadedLibraries = KrameriusLibrary.fromJsonArray(libraries);
      this.krameriusService.allLibrariesLoadedSubject.next();
    });
  }

  // ===== Helpers pro klíč diagnostiky =====
  private key(groupCode: string, itemCode: string) { return `${groupCode}:${itemCode}`; }

  // ===== Perzistence: DIAGNOSTIKY =====
  private persistSelectedDiagnostics() {
    const arr = Array.from(this.selectedDiagnostics.values());
    LocalStorage.setStringProperty(this.LS_DIAGS_KEY, JSON.stringify(arr));
  }

  private restoreSelectedDiagnostics() {
    try {
      const raw = LocalStorage.getStringProperty(this.LS_DIAGS_KEY, '[]');
      const arr: string[] = JSON.parse(raw);
      this.selectedDiagnostics = new Set(arr);
    } catch { /* ignore */ }
  }

  // ===== Perzistence: KNIHOVNY =====
  private persistSelectedLibraries() {
    const codes = this.librarySelectedLibrariesCopy.map(l => l.code).filter(Boolean);
    LocalStorage.setStringProperty(this.LS_LIBS_KEY, JSON.stringify(codes));
    this.allLibrariesSelected = codes.length === this.krameriusService.allLoadedLibraries.length;
  }
  private restoreSelectedLibraries() {
    try {
      const raw = LocalStorage.getStringProperty(this.LS_LIBS_KEY, '[]');
      const codes: string[] = JSON.parse(raw);
      const byCode = new Set(codes);
      this.librarySelectedLibrariesCopy = this.krameriusService.allLoadedLibraries
        .filter(l => byCode.has(l.code));
      this.allLibrariesSelected = this.librarySelectedLibrariesCopy.length === this.krameriusService.allLoadedLibraries.length;
    } catch {
      this.allLibrariesSelected = false;
    }
  }

  // ===== UI stav diagnostik =====
  isItemSelected(groupCode: string, itemCode: string): boolean {
    return this.selectedDiagnostics.has(this.key(groupCode, itemCode));
  }

  toggleItem(groupCode: string, itemCode: string): void {
    const k = this.key(groupCode, itemCode);
    if (this.selectedDiagnostics.has(k)) this.selectedDiagnostics.delete(k);
    else this.selectedDiagnostics.add(k);
    this.persistSelectedDiagnostics();
  }

  groupItems(groupCode: string): DiagnosticItem[] {
    return this.diagnosticsGroups.find(g => g.code === groupCode)?.items ?? [];
  }

  isGroupChecked(groupCode: string): boolean {
    const items = this.groupItems(groupCode);
    return items.length > 0 && items.every(it => this.selectedDiagnostics.has(this.key(groupCode, it.code)));
  }

  groupSelectedCount(groupCode: string): number {
    const items = this.groupItems(groupCode);
    let cnt = 0;
    for (const it of items) if (this.selectedDiagnostics.has(this.key(groupCode, it.code))) cnt++;
    return cnt;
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
    this.persistSelectedDiagnostics();
  }

  // ===== UI: knihovny =====
  libraryToggleAllClicked(): void {
    if (this.allLibrariesSelected) {
      this.librarySelectedLibrariesCopy = [];
      this.allLibrariesSelected = false;
    } else {
      this.librarySelectedLibrariesCopy = [...this.krameriusService.allLoadedLibraries];
      this.allLibrariesSelected = true;
    }
    this.persistSelectedLibraries();
  }

  isSelectedLibrary(library: any) {
    return this.librarySelectedLibrariesCopy.some((l) => library.code === l.code);
  }

  toggleLibrary(library: any) {
    const index = this.librarySelectedLibrariesCopy.findIndex((l: any) => l.code === library.code);

    if (index === -1) this.librarySelectedLibrariesCopy.push(library);
    else this.librarySelectedLibrariesCopy.splice(index, 1);

    this.persistSelectedLibraries();
  }

  filterLibrariesInLibrary(input: string) {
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


  // ===== Start diagnostik =====
  onStart() {
    this.persistSelectedLibraries();
    this.persistSelectedDiagnostics();

    const selections: DiagnosticSelection[] = [];
    for (const g of this.diagnosticsGroups) {
      for (const it of g.items) {
        const key = `${g.code}:${it.code}`;
        if (this.selectedDiagnostics.has(key)) {
          selections.push({
            groupCode: g.code,
            groupLabel: this.translate.instant(g.label),
            itemCode: it.code,
            label: this.translate.instant(it.label)
          });
        }
      }
    }
    const libs = [...this.librarySelectedLibrariesCopy];

    this.diag.runDiagnostics(libs, selections);
    this.router.navigate(['/kramerius', 'diagnostics', 'aggregations'], { relativeTo: this.route });
  }


  onCancel() {
    this.selectedDiagnostics.clear();
    this.showResults = false;

  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {

    if (event.key === 'Enter' && event.shiftKey) {
      event.preventDefault();
      this.onStart();
    }
  }
}

type DiagnosticItem = { code: string; label: string };
type DiagnosticGroup = { code: string; label: string; items: DiagnosticItem[] };
