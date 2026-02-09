import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { DiagnosticSelection, KrameriusDiagnosticsService } from '../../../services/kramerius-diagnostics.service';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { TranslateService } from '@ngx-translate/core';
import { downloadCsv } from '../../../utils/csv-utils';

@Component({
  selector: 'app-kramerius-diagnostics-aggregations',
  templateUrl: './kramerius-diagnostics-aggregations.component.html',
  styleUrl: './kramerius-diagnostics-aggregations.component.scss'
})
export class KrameriusDiagnosticsAggregationsComponent implements OnInit, AfterViewInit, OnDestroy {

  tableScrolled = false;
  @ViewChild('sc', { static: true }) private sc!: ElementRef<HTMLDivElement>;

  sortColumn: string | null = null;
  sortDirection: 'asc' | 'desc' = 'desc';

  private sub = new Subscription();

  constructor(
    public diag: KrameriusDiagnosticsService,
    private router: Router,
    public krameriusService: KrameriusSearchService,
    public translate: TranslateService
  ) { }

  ngOnInit(): void {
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

  openTotal(lib: KrameriusLibrary) {
    this.krameriusService.recordsLibrary = lib;
    this.krameriusService.diagnosticsRawFq = null;
    this.krameriusService.doubleAggRowFilter = null;
    this.krameriusService.doubleAggColFilter = null;

    this.krameriusService.page = 1;
    this.krameriusService.setVisibleView('records');
    this.krameriusService.startSearchTableRecords();;
    this.router.navigate(['/kramerius', 'diagnostics', 'results']);
  }



  openCell(lib: KrameriusLibrary, sel: DiagnosticSelection) {
    this.krameriusService.recordsLibrary = lib;

    this.krameriusService.diagnosticsRawFq = sel.itemCode;
    this.krameriusService.doubleAggRowFilter = null;
    this.krameriusService.doubleAggColFilter = null;

    this.krameriusService.page = 1;
    this.krameriusService.setVisibleView('records');
    this.krameriusService.startSearchTableRecords();;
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

  get groupedRows(): AnyRow[] {
    const groupsOrder: string[] = [];
    const byGroup = new Map<string, { label: string; items: DiagnosticSelection[] }>();

    for (const sel of this.diag.rows) {
      if (!byGroup.has(sel.groupCode)) {
        byGroup.set(sel.groupCode, { label: sel.groupLabel, items: [] });
        groupsOrder.push(sel.groupCode);
      }
      byGroup.get(sel.groupCode)!.items.push(sel);
    }

    const col = this.sortColumn;
    const dir = this.sortDirection === 'asc' ? 1 : -1;

    const out: AnyRow[] = [];
    for (const gCode of groupsOrder) {
      const group = byGroup.get(gCode)!;
      out.push({ kind: 'group', groupCode: gCode, groupLabel: group.label });

      const items = [...group.items];
      if (col) {
        items.sort((a, b) => {
          const keyA = `${a.groupCode}::${a.itemCode}`;
          const keyB = `${b.groupCode}::${b.itemCode}`;
          const va = Number(this.diag.matrix[keyA]?.[col] ?? 0);
          const vb = Number(this.diag.matrix[keyB]?.[col] ?? 0);
          return (va - vb) * dir;
        });
      }
      items.forEach(sel => out.push({ kind: 'item', sel }));
    }
    return out;
  }


  downloadCSV() {
    const libs = this.diag.libs;
    const headerTitle = this.translate.instant('krameriusDiagnosticsAggregations.csv_header_title');

    const lines: any[][] = [];
    lines.push([headerTitle, ...libs.map(l => l.code)]);

    const grouped = this.groupedRows;
    for (const row of grouped) {
      if (row.kind === 'group') {
        lines.push([row.groupLabel, ...libs.map(() => '')]);
      } else {
        const sel = row.sel;
        const key = `${sel.groupCode}::${sel.itemCode}`;
        const vals = libs.map(l => Number(this.diag.matrix[key]?.[l.code] ?? 0));
        lines.push([sel.label, ...vals]);
      }
    }

    downloadCsv(`Diagnostics-table.csv`, lines, { delimiter: ';', bom: true });
  }
}

type GroupHeaderRow = { kind: 'group'; groupCode: string; groupLabel: string };
type ItemRow = { kind: 'item'; sel: DiagnosticSelection };
type AnyRow = GroupHeaderRow | ItemRow;