import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { DiagnosticSelection, KrameriusDiagnosticsService } from '../../../services/kramerius-diagnostics.service';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';

@Component({
  selector: 'app-kramerius-diagnostics-aggregations',
  templateUrl: './kramerius-diagnostics-aggregations.component.html',
  styleUrl: './kramerius-diagnostics-aggregations.component.scss'
})
export class KrameriusDiagnosticsAggregationsComponent implements OnInit, AfterViewInit, OnDestroy {

  tableScrolled = false;
  @ViewChild('sc', { static: true }) private sc!: ElementRef<HTMLDivElement>;

  sortColumn: string | null = null;          // kód knihovny pro řazení řádků podle daného sloupečku
  sortDirection: 'asc' | 'desc' = 'desc';

  private sub = new Subscription();

  constructor(
    public diag: KrameriusDiagnosticsService,
    private router: Router,
    public krameriusService: KrameriusSearchService

  ) { }

  ngOnInit(): void {
    // když se načtou data, defaultně neseřazeno; případně můžeš předvolit první knihovnu
    this.sub.add(this.diag.ready$.subscribe());
  }

  ngAfterViewInit(): void {
    this.sc.nativeElement.addEventListener('scroll', () => {
      this.tableScrolled = this.sc.nativeElement.scrollLeft > 0;
    });
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
  // helper pro escapování (bereš ho už jinde, klidně reuse)
  private escapeSolrValue(v: unknown): string {
    const s = (v ?? '').toString();
    if (s === '') return '""';
    const escaped = s.replace(/([+\-!(){}\[\]^"~*?:\\/]|&&|\|\|)/g, '\\$1');
    return /\s/.test(s) ? `"${escaped}"` : escaped;
  }


  // klik na "Celkem" → všechny záznamy knihovny (bez diagnostického filtru)
  openTotal(lib: KrameriusLibrary) {
    this.krameriusService.recordsLibrary = lib;
    this.krameriusService.doubleAggRowFilter = null;
    this.krameriusService.doubleAggColFilter = null;

    this.krameriusService.page = 1;
    this.krameriusService.setVisibleView('records');         // zachová kompatibilitu
    this.krameriusService.startSearchTableRecords();

    this.router.navigate(['/kramerius', 'diagnostics', 'results']); // otevře komponentu se záznamy
  }

  // klik na buňku diagnostiky → nastav filtr field:value
  openCell(lib: KrameriusLibrary, sel: DiagnosticSelection) {
    this.krameriusService.recordsLibrary = lib;

    this.krameriusService.doubleAggRowFilter = {
      filterName: sel.groupCode,                            // např. 'root.model'
      filterValue: this.escapeSolrValue(sel.itemCode)       // např. periodical
    };
    this.krameriusService.doubleAggColFilter = null;

    this.krameriusService.page = 1;
    this.krameriusService.setVisibleView('records');
    this.krameriusService.startSearchTableRecords();

    this.router.navigate(['/kramerius', 'diagnostics', 'results']);
  }

  back() {
    this.router.navigate(['/kramerius', 'diagnostics']);
  }

  sortBy(libCode: string) {
    if (this.sortColumn === libCode) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = libCode;
      this.sortDirection = 'desc';
    }
  }

  /** vrátí řádky seřazené podle vybraného sloupce (pokud zvolen) */
  get sortedRows() {
    const rows = [...this.diag.rows];
    if (!this.sortColumn) return rows;

    const col = this.sortColumn;
    const dir = this.sortDirection === 'asc' ? 1 : -1;

    rows.sort((a, b) => {
      const keyA = `${a.groupCode}::${a.itemCode}`;
      const keyB = `${b.groupCode}::${b.itemCode}`;
      const va = Number(this.diag.matrix[keyA]?.[col] ?? 0);
      const vb = Number(this.diag.matrix[keyB]?.[col] ?? 0);
      return (va - vb) * dir;
    });
    return rows;
  }

  private csvCell(v: unknown): string {
    const s = String(v ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  }

  downloadCSV() {
    const lines: string[] = [];
    const libs = this.diag.libs;

    // hlavička
    lines.push(['Diagnostika', ...libs.map(l => l.code)].map(v => this.csvCell(v)).join(','));

    // řádek Celkem
    lines.push(['Celkem', ...libs.map(l => Number(this.diag.totalsByLib[l.code] ?? 0))].map(v => this.csvCell(v)).join(','));

    // řádky diagnostik
    for (const sel of this.diag.rows) {
      const key = `${sel.groupCode}::${sel.itemCode}`;
      const vals = libs.map(l => Number(this.diag.matrix[key]?.[l.code] ?? 0));
      lines.push([sel.label, ...vals].map(v => this.csvCell(v)).join(','));
    }

    const csv = '\uFEFF' + lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    a.href = url;
    a.setAttribute('download', `kramerius_diagnostics_${ts}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}
