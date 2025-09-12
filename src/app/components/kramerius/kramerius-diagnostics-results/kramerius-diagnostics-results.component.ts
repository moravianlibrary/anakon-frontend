import { Component, HostListener, OnInit, ViewChild } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusResultComponent } from '../kramerius-result/kramerius-result.component';
import { KrameriusTranslateService } from '../../../services/kramerius-translate.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-kramerius-diagnostics-results',
  templateUrl: './kramerius-diagnostics-results.component.html',
  styleUrls: ['./kramerius-diagnostics-results.component.scss']
})
export class KrameriusDiagnosticsResultsComponent implements OnInit {
  @ViewChild('krameriusResultComponent', { static: false }) krameriusResultComponent: KrameriusResultComponent;

  modalOpen = false;
  openHeaderIndex = -1;

  itemsPerPageList = ['10', '50', '100', '200', '500', '1000', '20000'];

  constructor(
    public krameriusService: KrameriusSearchService,
    public krTranslate: KrameriusTranslateService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.krameriusService.ruleKeyItems = this.krTranslate.getRuleKeyDropdownItems();
    console.log(this.krameriusService.ruleKeyItems);

    const keep = (t: string = '') =>
      !/\(\s*OD\s*-\s*DO\s*\)/i.test(t) && t.trim().toLowerCase() !== 'datum' && t.trim().toLowerCase() !== 'obsahuje souřadnice';

    this.krameriusService.ruleKeyAddColumnItems = (this.krameriusService.ruleKeyItems || [])
      .map(g => ({
        ...g,
        groupItems: (g.groupItems || []).filter(it => keep(it.groupItemTitle || ''))
      }))
      .filter(g => (g.groupItems?.length ?? 0) > 0);
  }

  onBack() {
    // zpět do agregací diagnostik
    this.router.navigate(['/kramerius', 'diagnostics', 'aggregations']);
  }

  onChangeResultsPage(index: number) {
    this.krameriusService.onPageChanged(index);
  }

  onAddTableField(value: any) {
    const def = this.krTranslate.getDefinition(value.itemTitle);
    const code = def?.code || def?.title || '';
    this.krameriusService.addTableColumn(code);
  }

  removeColumn(code: string) { this.krameriusService.removeTableColumn(code); }
  resetColumns() { this.krameriusService.resetTableColumns(); }

  onOpenKrameriusModal(index: number, event: any): void {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A') return;
    this.krameriusService.changeCurrentRecordByIndex(index);
    this.krameriusResultComponent.openModal();
    this.modalOpen = true;
  }
  onCloseKrameriusModal() { this.modalOpen = false; this.krameriusService.currentRecordPid = ''; }
  onChangeResult(newIndex: number) { this.krameriusService.changeCurrentRecordByIndex(newIndex); }

  onChangeItemsPerPage(value: string) {
    const count = Number(value.replace(/\s+/g, ''));
    this.krameriusService.itemsPerPage = count;
    this.krameriusService.page = 1;
    this.krameriusService.tableRecordsLoading = true;
    this.krameriusService.startSearchTableRecords();
  }

  onSortClick(sortingColumn: string) {
    if (this.krameriusService.recordsTableSortingColumn === sortingColumn) {
      this.krameriusService.sortOrder = this.krameriusService.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.krameriusService.recordsTableSortingColumn = sortingColumn;
      this.krameriusService.sortOrder = 'desc';
    }
    this.krameriusService.startSearchTableRecords();
  }

  private escapeCSV(value: any): string {
    const str = String(value ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  }
  onDownloadTableAsCSV() {
    const cols = this.krameriusService.recordsTableColumns;
    const rows: string[] = [cols.join(',')];
    this.krameriusService.solrDataForTable.forEach(result => {
      rows.push(cols.map(c => this.escapeCSV(this.krameriusService.getCell(result, c))).join(','));
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'results.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  toggleHeaderTools(idx: number, ev: MouseEvent): void {
    ev.stopPropagation();
    this.openHeaderIndex = (this.openHeaderIndex === idx) ? -1 : idx;
  }
  @HostListener('document:click', ['$event'])
  handleOutsideClick(ev: MouseEvent) {
    const el = ev.target as HTMLElement;
    if (this.openHeaderIndex !== -1 && !el.closest('.tools')) this.openHeaderIndex = -1;
  }

  moveLeft(idx: number) {
    if (idx <= 0) return;
    this.krameriusService.moveTableColumn(idx, idx - 1);
    this.openHeaderIndex = idx - 1;
  }
  moveRight(idx: number) {
    if (idx >= this.krameriusService.recordsTableColumns.length - 1) return;
    this.krameriusService.moveTableColumn(idx, idx + 1);
    this.openHeaderIndex = idx + 1;
  }
  removeColumnAt(idx: number) {
    const code = this.krameriusService.recordsTableColumns[idx];
    if (!code) return;
    this.krameriusService.removeTableColumn(code);
    this.openHeaderIndex = -1;
  }
  sortBy(col: string) {
    if (this.krameriusService.recordsTableSortingColumn === col) {
      this.krameriusService.sortOrder =
        this.krameriusService.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.krameriusService.recordsTableSortingColumn = col;
      this.krameriusService.sortOrder = 'asc';
    }
    this.krameriusService.startSearchTableRecords();
  }
}
function keep(arg0: string): unknown {
  throw new Error('Function not implemented.');
}

