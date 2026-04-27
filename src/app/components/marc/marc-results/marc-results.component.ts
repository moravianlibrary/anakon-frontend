import { AfterViewChecked, AfterViewInit, ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MarcSearchService } from '../../../services/marc-search.service';
import { MarcResultComponent } from '../marc-result/marc-result.component';
import { MARCTranslateService } from '../../../services/marc-translate.service';
import { AggregationTableData } from '../../../models/marc-aggregation-table-data.model';
import { determineFieldType, extractFieldCode } from '../../../utils/marc-utils';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { DropdownService } from '../../../services/dropdown.service';
import { SavedQueriesFacade } from '../../../services/saved-queries-facade.service';
import { MARCQuery } from '../../../models/marc-query.model';
import { TranslateService } from '@ngx-translate/core';
import { from, fromEvent, of, Subject } from 'rxjs';
import { catchError, concatMap, defaultIfEmpty, filter, finalize, map, mergeMap, take, takeUntil, tap } from 'rxjs/operators'; import { RegistrDigitalizaceApiService } from '../../../services/registr-digitalizace-api.service';
import { downloadCsv } from '../../../utils/csv-utils';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { ActivatedRoute, Router } from '@angular/router';

type RdczInfo = { url: string; owner: string; ccnbs: string[]; uiUrl: string; titulId?: string | number };

@Component({
  selector: 'app-marc-results',
  templateUrl: './marc-results.component.html',
  styleUrl: './marc-results.component.scss'
})
export class MarcResultsComponent implements AfterViewChecked, OnInit, AfterViewInit, OnDestroy {
  @ViewChild('marcResultComponent', { static: false }) marcResultComponent: MarcResultComponent;
  @ViewChild('dialogInput') inputElement!: ElementRef;

  @ViewChild('saveQueryInput')
  set saveQueryInput(el: ElementRef<HTMLInputElement> | undefined) {
    if (el) {
      setTimeout(() => {
        el.nativeElement.focus();
        el.nativeElement.select();
      }, 0);
    }
  }

  private _resultsScroller?: CdkVirtualScrollViewport;
  private _resultsHeaderInner?: HTMLElement;
  private resultsSyncInitialized = false;


  @ViewChild('resultsScroller')
  set resultsScroller(vp: CdkVirtualScrollViewport | undefined) {
    this._resultsScroller = vp;
    this.tryInitResultsSync();
  }

  @ViewChild('resultsHeaderInner', { read: ElementRef })
  set resultsHeaderInner(el: ElementRef<HTMLElement> | undefined) {
    this._resultsHeaderInner = el?.nativeElement;
    this.tryInitResultsSync();
  }

  columnCutStates: { [key: string]: boolean } = {};

  itemsPerPageList = [
    '10',
    '50',
    '100',
    '200',
    '500',
    '1000',
    '5000',
    '10000',
    '20000'
  ];
  modalOpen = false;

  openHeaderIndex: number = -1;

  columnRegexes: { [key: string]: string } = {};
  editingField: string | null = null;
  writingRegex: string;

  snackbarVisible = false;
  snackbarMessage = '';
  snackbarStatus: 'info' | 'success' | 'error' = 'info';

  showSaveQueryDialog = false;
  queryName: string = '';

  snackBarVisible: boolean = false;
  snackBarMessage = '';

  displayAggData = (aggResult: AggregationTableData) => aggResult.keyValuePairs.toString();

  getAggLabel = (row: AggregationTableData | null | undefined): string =>
    row ? this.marcSearchService.getAggOptionLabel(row) : '';

  rdczColumnsVisible = false;
  rdczLoading = false;
  rdczLookupDone = false;
  rdczDoneCount = 0;
  rdczTotalCount = 0;
  private rdczNoCcnbMap: Record<number, boolean> = {};

  private rdczMap: Record<number, RdczInfo> = {};
  private destroy$ = new Subject<void>();

  openField = '';


  toolsPos = { left: 0, top: 0 };

  private lastHeaderThEl: HTMLElement | null = null;


  constructor(
    public marcSearchService: MarcSearchService,
    public marcTranslateService: MARCTranslateService,
    private cdRef: ChangeDetectorRef,
    private savedQueriesFacade: SavedQueriesFacade,
    private sanitizer: DomSanitizer,
    public dropdownService: DropdownService,
    private translate: TranslateService,
    private rdApi: RegistrDigitalizaceApiService,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.prepareFilteredResults();
    this.marcSearchService.showResults$.subscribe((show) => {
      if (show) {
        this.rdczColumnsVisible = false;
        this.rdczLoading = false;
        this.rdczLookupDone = false;
        this.rdczMap = {};
        this.rdczNoCcnbMap = {};
        this.prepareFilteredResults();
      }
    })
  }


  ngAfterViewInit(): void {
    this.initResultsHorizontalSync();
  }

  private tryInitResultsSync(): void {
    // sync chceme jen ve view "results"
    if (this.marcSearchService.visibleView !== 'results') {
      this.resultsSyncInitialized = false; // při návratu do agg dovol znovu init
      return;
    }

    const vp = this._resultsScroller;
    const headerInner = this._resultsHeaderInner;
    if (!vp || !headerInner) return;

    if (this.resultsSyncInitialized) {
      // i když už je init, po přepnutí view se hodí přepočítat šířky
      this.recomputeScrollbarWidth(vp);
      this.syncResultsHeader(vp.elementRef.nativeElement as HTMLElement, headerInner);
      return;
    }

    this.resultsSyncInitialized = true;

    this.recomputeScrollbarWidth(vp);
    const scrollerEl = vp.elementRef.nativeElement as HTMLElement;
    this.syncResultsHeader(scrollerEl, headerInner);

    vp.elementScrolled()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.syncResultsHeader(scrollerEl, headerInner);
        if (this.openHeaderIndex !== -1) this.positionToolsOverlay();
      });

    requestAnimationFrame(() => {
      vp.checkViewportSize();
      this.recomputeScrollbarWidth(vp);
      this.syncResultsHeader(scrollerEl, headerInner);
    });
  }

  private recomputeScrollbarWidth(vp: CdkVirtualScrollViewport): void {
    const el = vp.elementRef.nativeElement as HTMLElement;
    const sbw = el.offsetWidth - el.clientWidth;
    const wrapper = el.closest('.results-table-wrapper') as HTMLElement | null;
    if (wrapper) wrapper.style.setProperty('--sbw', `${Math.max(0, sbw)}px`);
  }


  private initResultsHorizontalSync(): void {
    const vp = this.resultsScroller;
    const headerInner = this.resultsHeaderInner?.nativeElement;
    if (!vp || !headerInner) return;

    const scrollerEl = vp.elementRef.nativeElement as HTMLElement;

    this.syncResultsHeader(scrollerEl, headerInner);

    vp.elementScrolled()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.syncResultsHeader(scrollerEl, headerInner);
        if (this.openHeaderIndex !== -1) this.positionToolsOverlay();
      });
  }


  private syncResultsHeader(scrollerEl: HTMLElement, headerInner: HTMLElement): void {
    headerInner.scrollLeft = scrollerEl.scrollLeft;

    const sbw = scrollerEl.offsetWidth - scrollerEl.clientWidth;
    const wrapper = headerInner.closest('.results-table-wrapper') as HTMLElement | null;
    if (wrapper) wrapper.style.setProperty('--sbw', `${Math.max(0, sbw)}px`);
  }


  ngAfterViewChecked(): void {
    this.cdRef.detectChanges();
  }


  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onResultsScroll(viewport: CdkVirtualScrollViewport, headerEl: HTMLElement): void {
    const scrollerEl = viewport.elementRef.nativeElement as HTMLElement;
    headerEl.scrollLeft = scrollerEl.scrollLeft;

    const sbw = scrollerEl.offsetWidth - scrollerEl.clientWidth;
    const wrapper = headerEl.closest('.results-table-wrapper') as HTMLElement | null;
    if (wrapper) wrapper.style.setProperty('--sbw', `${Math.max(0, sbw)}px`);
  }



  get rdczProgressText(): string {
    if (!this.rdczTotalCount) return '';
    return `${this.rdczDoneCount}/${this.rdczTotalCount}`;
  }

  getRdcz(idx: number): RdczInfo | null {
    return this.rdczMap[idx] ?? null;
  }

  onConnectRegister(): void {
    const hits = this.marcSearchService.results || [];
    if (!hits.length) {
      this.showSnackbar('Nejsou žádné načtené výsledky.', 'info');
      return;
    }

    this.rdczColumnsVisible = true;
    this.rdczLoading = true;
    this.rdczLookupDone = false;
    this.rdczDoneCount = 0;
    this.rdczTotalCount = hits.length;
    this.rdczMap = {};
    this.rdczNoCcnbMap = {};

    const indices = hits.map((_, i) => i);

    from(indices).pipe(
      mergeMap((idx) => this.lookupRdczForRecord(idx), 5),
      tap(() => this.rdczDoneCount++),
      finalize(() => {
        this.rdczLoading = false;
        this.rdczLookupDone = true;
        this.showSnackbar('Propojení s registrem digitalizace dokončeno.', 'success');
      }),
      takeUntil(this.destroy$)
    ).subscribe({
      error: (err) => {
        console.error('RD propojení chyba', err);
        this.rdczLoading = false;
        this.rdczLookupDone = true;
        this.showSnackbar('Chyba při propojení s registrem digitalizace.', 'error');
      }
    });
  }

  private lookupRdczForRecord(recordIdx: number) {
    const hit = this.marcSearchService.results?.[recordIdx];
    const candidates = this.extractCcnbCandidatesFromHit(hit);

    if (!candidates.length) {
      this.rdczNoCcnbMap[recordIdx] = true;
      return of(null);
    }

    return from(candidates).pipe(
      concatMap((ccnb) =>
        this.rdApi.searchByCcnb(ccnb, 1, 0).pipe(
          map(res => this.extractRdczInfoFromSearch(res, candidates)),
          catchError(() => of(null))
        )
      ),
      filter((info): info is RdczInfo => !!info),
      take(1),
      defaultIfEmpty(null),
      tap((info) => {
        if (info) {
          this.rdczMap[recordIdx] = info;
        }
      })
    );
  }

  hasNoCcnb(idx: number): boolean {
    return !!this.rdczNoCcnbMap[idx];
  }

  private extractCcnbCandidatesFromHit(hit: any): string[] {
    const df015 = hit?._source?.df_015;
    const rawVals: string[] = [];

    if (Array.isArray(df015)) {
      for (const item of df015) {
        const a = item?.a ?? item?.a_full;
        const z = item?.z ?? item?.z_full;

        if (typeof a === 'string') {
          rawVals.push(a);
        } else if (Array.isArray(a)) {
          rawVals.push(...a);
        }

        if (typeof z === 'string') {
          rawVals.push(z);
        } else if (Array.isArray(z)) {
          rawVals.push(...z);
        }
      }
    }

    const out: string[] = [];
    for (const v of rawVals) {
      if (typeof v !== 'string') continue;

      const s = v.trim();
      if (!s) continue;

      const m = s.match(/(cnb\d+)/i);
      if (!m) continue;

      const ccnb = m[1].toLowerCase();
      if (!out.includes(ccnb)) out.push(ccnb);
    }

    return out;
  }

  private extractRdczInfoFromSearch(res: any, usedCcnbs: string[]): RdczInfo | null {
    const doc = res?.response?.docs?.[0];
    if (!doc) return null;

    const url = (doc.url ?? '').toString().trim();
    const owner = (doc.vlastnik ?? '').toString().trim();
    const titulId = doc.titul_id;

    if (!url && !owner) return null;

    const uiUrl = this.buildRdczUiUrl(usedCcnbs);

    return { url, owner, ccnbs: usedCcnbs, uiUrl, titulId };
  }

  private buildRdczUiUrl(ccnbs: string[]): string {
    const uniq = Array.from(new Set((ccnbs || []).map(s => (s || '').trim().toLowerCase()).filter(Boolean)));
    if (!uniq.length) return '';

    const q = uniq.join(' OR ');
    const adv = encodeURIComponent(JSON.stringify({ ccnb: q }));
    return `https://registrdigitalizace.cz/results;adv=${adv}`;
  }


  testRd(): void {
    this.rdApi.searchByCcnb('cnb000449620', 1).subscribe({
      next: res => console.log('RD rdcz', res),
      error: err => console.error('RD chyba', err),
    });
  }

  onOpenSaveQueryDialog() {
    this.showSaveQueryDialog = true;

    this.queryName = this.marcSearchService.activeSavedQueryLabel || '';

    setTimeout(() => {
      this.inputElement.nativeElement.focus();
    }, 0);
  }

  saveQueryAsNew() {
    const label = this.queryName.trim();
    if (!label) return;

    const copy = this.marcSearchService.deepCopyQuery(this.marcSearchService.query);

    this.savedQueriesFacade.save<MARCQuery>(label, 'marc', copy).subscribe({
      next: (savedItem) => {
        this.showSaveQueryDialog = false;

        if (savedItem) {
          this.marcSearchService.activeSavedQueryId = savedItem.id;
          this.marcSearchService.activeSavedQueryLabel = savedItem.label;

          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { saved: savedItem.id },
            queryParamsHandling: 'merge'
          });
        }

        this.snackBarMessage = `Dotaz "${label}" byl uložen jako nový.`;
        this.snackBarVisible = true;
        setTimeout(() => this.closeSnackBar(), 3000);
      },
      error: err => {
        console.error('Chyba při ukládání nového dotazu', err);
        alert('Chyba při ukládání.');
      }
    });
  }

  updateExistingQuery() {
    const label = this.queryName.trim();
    const id = this.marcSearchService.activeSavedQueryId;
    if (!label || !id) return;

    const copy = this.marcSearchService.deepCopyQuery(this.marcSearchService.query);

    this.savedQueriesFacade.update<MARCQuery>(id, label, 'marc', copy).subscribe({
      next: (updatedItem) => {
        this.showSaveQueryDialog = false;

        if (updatedItem) {
          this.marcSearchService.activeSavedQueryLabel = updatedItem.label;
        }

        this.snackBarMessage = `Změny v dotazu "${label}" byly uloženy.`;
        this.snackBarVisible = true;
        setTimeout(() => this.closeSnackBar(), 3000);
      },
      error: err => {
        console.error('Chyba při aktualizaci dotazu', err);
        alert('Chyba při ukládání změn.');
      }
    });
  }

  closeAnyDialog() {
    this.queryName = '';
    this.showSaveQueryDialog = false;
  }

  closeSnackBar() {
    this.snackBarVisible = false;
    this.snackBarMessage = '';
  }

  selectAll(event: any) {
    event.target.select();
  }

  queryNameFilled() {
    return this.queryName.length !== 0;
  }

  onMoveFieldLeft(index: number): void {
    if (index > 0) {
      const fields = this.marcSearchService.searchedQuery.tableFields;

      [fields[index - 1], fields[index]] = [fields[index], fields[index - 1]];

      this.marcSearchService.searchedQuery.tableFields = [...fields];

      this.openHeaderIndex = -1;
    }
  }

  onMoveFieldRight(index: number): void {
    const fields = this.marcSearchService.searchedQuery.tableFields;

    if (index < fields.length - 1) {
      [fields[index], fields[index + 1]] = [fields[index + 1], fields[index]];

      this.marcSearchService.searchedQuery.tableFields = [...fields];
      this.openHeaderIndex = -1;
    }
  }

  getCurrentRdczInfo(): RdczInfo | null {
    if (!this.rdczLookupDone) return null;
    const localIdx = (this.marcSearchService.getCurrentIndex() ?? 0) - (this.marcSearchService.searchFrom() ?? 0);
    if (isNaN(localIdx) || localIdx < 0) return null;
    return this.rdczMap?.[localIdx] ?? null;
  }

  onOpenMarcModal(index: number, event: any) {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A') {
      return;
    }
    this.marcResultComponent.openModal(index + this.marcSearchService.searchFrom());
    this.modalOpen = true;
  }

  onCloseMarcModal() {
    this.modalOpen = false;
  }




  getFormattedFieldValue(field: string, result: any): string {
    if (field.endsWith('.ind_1') || field.endsWith('.ind_2')) {
      const key = this.toLeaderAliasKey(field);
      const v = result[key] ?? result[field];
      return typeof v === 'string' ? v.replace(/_/g, '') : '';
    }

    const key = this.toLeaderAliasKey(field);
    return result[key] ?? '';
  }


  getFieldValues(result: any, fieldFullCode: string): string[] {
    const fieldType = determineFieldType(extractFieldCode(fieldFullCode));
    const { fieldCode, subfieldCode } = this.marcTranslateService.parseFullCode(fieldFullCode);
    const fieldData = result._source?.[fieldType + '_' + fieldCode];

    if (Array.isArray(fieldData) && subfieldCode) {
      return fieldData.map((item: any) => item?.[subfieldCode] || 'N/A');
    }

    if (fieldData) {
      if (fieldType == 'cf') {

        if (subfieldCode) {
          let indexes = subfieldCode.split('-');
          let indexFrom = Number(indexes[0]);
          let indexTo = Number(indexes[1]);

          if (!isNaN(indexFrom) && !isNaN(indexTo) && indexFrom <= indexTo) {
            return [fieldData.slice(indexFrom, indexTo + 1)];
          }

          if (!isNaN(indexFrom)) {
            return [fieldData.slice(indexFrom)];
          }
          return [fieldData];

        }
        return [fieldData]
      }
      if (subfieldCode) {
        return [fieldData?.[subfieldCode]]
      }
      return [fieldData];

    }
    return ['N/A'];
  }

  onAddTableField(value: any) {
    const fieldCode = value.groupCode;
    const fieldType = determineFieldType(fieldCode);

    const rawSub = value.itemCode;
    const subfieldCode = fieldType === 'df' && rawSub ? rawSub.toLowerCase() : rawSub;

    const fullCode = `${fieldCode === 'LEADER' ? '' : fieldType + '_'}${fieldCode}${subfieldCode ? '.' + subfieldCode : ''}`;

    console.log(fullCode);

    if (!this.marcSearchService.searchedQuery.tableFields.includes(fullCode)) {
      this.marcSearchService.searchedQuery.tableFields.push(fullCode);
      this.marcSearchService.searchedQuery.tableFields = this.marcSearchService.sortTableFields(this.marcSearchService.searchedQuery.tableFields);
    }

    if (!this.marcSearchService.queryForSaving.tableFields.includes(fullCode)) {
      this.marcSearchService.queryForSaving.tableFields.push(fullCode);
      this.marcSearchService.queryForSaving.tableFields = this.marcSearchService.sortTableFields(this.marcSearchService.searchedQuery.tableFields);
    }
    this.prepareFilteredResults();
  }

  onRemoveTableField(field: string) {
    this.marcSearchService.searchedQuery.tableFields = this.marcSearchService.searchedQuery.tableFields.filter(
      tableField => tableField !== field
    );
  }

  onChangeItemsPerPage(value: string) {
    const count = Number(value.replace(/\s+/g, ''));

    if (this.marcSearchService.previousView === 'agg'
      && this.marcSearchService.visibleView === 'results') {
      this.marcSearchService.itemsPerPage = count;
      this.marcSearchService.page = 1;
      this.marcSearchService
        .searchInAgg(this.marcSearchService.currentAggResultRow,
          this.marcSearchService.currentAggResultIndex)
        .subscribe(() => {
          requestAnimationFrame(() => this.tryInitResultsSync());
        });
    } else {
      if (this.marcSearchService.visibleView === 'agg') {
        this.marcSearchService.itemsPerPageAgg = count;
        this.marcSearchService.pageAgg = 1;
      } else {
        this.marcSearchService.itemsPerPage = count;
        this.marcSearchService.page = 1;
      }
      this.marcSearchService.search(false).subscribe();
    }
  }


  canSort(fieldCode: string) {
    const fieldType = determineFieldType(extractFieldCode(fieldCode));

    return !(fieldType === 'cf' && (this.marcTranslateService.parseFullCode(fieldCode).subfieldCode));
  }


  onSort(sortField: string) {
    const fieldType = determineFieldType(extractFieldCode(sortField));

    if (fieldType === 'cf' && (this.marcTranslateService.parseFullCode(sortField).subfieldCode)) {
      return;
    }

    if (this.marcSearchService.sortFieldFullCode === sortField) {
      this.marcSearchService.sortOrder = this.marcSearchService.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.marcSearchService.sortFieldFullCode = sortField;
      this.marcSearchService.sortOrder = 'asc';
    }

    this.marcSearchService.page = 1;

    if (this.marcSearchService.previousView === 'agg') {
      this.marcSearchService
        .searchInAgg(this.marcSearchService.currentAggResultRow, this.marcSearchService.currentAggResultIndex)
        .subscribe(() => { });
    } else {
      this.marcSearchService.search(false).subscribe(() => { });
    }
  }


  onSortAgg(aggField: string) {
    if (this.marcSearchService.sortAggField === aggField) {
      if (this.marcSearchService.sortAggOrder === 'asc') {
        this.marcSearchService.sortAggOrder = 'desc';
      } else {
        this.marcSearchService.sortAggOrder = 'asc';
      }
    } else {
      this.marcSearchService.sortAggField = aggField;
      this.marcSearchService.sortAggOrder = 'asc';
    }
    this.marcSearchService.sortAggTable();
  }

  checkTextOverflow(element: HTMLElement): boolean {
    if (!element) return false;
    return element.scrollWidth > element.clientWidth;
  }


  onClickPrevAggResult() {
    const newIndex = this.marcSearchService.currentAggResultIndex - 1;
    if (newIndex >= this.marcSearchService.aggOriginStart()) {
      this.onClickAggRow(this.marcSearchService.aggResults[newIndex], newIndex);
    }
  }

  onClickNextAggResult() {
    const svc = this.marcSearchService;
    const newIndex = svc.currentAggResultIndex + 1;
    if (newIndex <= svc.aggOriginEnd()) {
      this.onClickAggRow(svc.aggResults[newIndex], newIndex);
    }
  }

  onChangeAggResult(row: AggregationTableData) {
    const idx = this.marcSearchService.getGlobalIndexForAggRow(row);
    if (idx >= this.marcSearchService.aggOriginStart() && idx <= this.marcSearchService.aggOriginEnd()) {
      this.onClickAggRow(row, idx);
    }
  }


  onClickAggRow(row: AggregationTableData, index: number) {
    this.marcSearchService.page = 1;
    console.log(row);


    this.marcSearchService.setAggOrigin(
      this.marcSearchService.pageAgg,
      this.marcSearchService.itemsPerPageAgg
    );

    this.marcSearchService.searchInAgg(row, index).subscribe(() => { });
  }


  onSortAggClick(sortField: string) {
    if (this.marcSearchService.sortAggField === sortField) {
      this.marcSearchService.sortAggOrder = this.marcSearchService.sortAggOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.marcSearchService.sortAggField = sortField;
      this.marcSearchService.sortAggOrder = 'asc';
    }
    this.marcSearchService.search(false).subscribe();
  }


  onPageChanged(index: number) {
    this.marcSearchService.onPageChanged(index).subscribe();
  }


  sanitizeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }


  onDownloadTableAsCSV() {
    if (this.marcSearchService.visibleView === 'agg') {
      const aggKeys = this.marcSearchService.searchedAggKeys;
      const lines: any[][] = [];

      lines.push([...aggKeys, 'count']);

      const slice = this.marcSearchService.getAggPageSlice();
      slice.forEach(row => {
        const cols = aggKeys.map(k => row.keyValuePairs?.[k] ?? 'NaN');
        cols.push(row.count.toString());
        lines.push(cols);
      });

      downloadCsv('Marc-table.csv', lines, { bom: true });
      return;
    }

    const fields = this.marcSearchService.searchedQuery.tableFields;
    const lines: any[][] = [];

    const headerRow = [...fields];
    if (this.rdczColumnsVisible) {
      headerRow.push('Odkaz do RD', 'RD URL', 'RD vlastník');
    }
    lines.push(headerRow);

    this.marcSearchService.filteredResults.forEach(result => {
      const row = fields.map(field => {
        const value = result[field] ?? '';

        if (field === 'df_856.u' && typeof value === 'string') {
          return value
            .split('|')
            .map(s => s.trim())
            .filter(Boolean)
            .join(' | ');
        }

        return value;
      });

      if (this.rdczColumnsVisible) {
        const rdInfo = this.getRdcz(Number(result.index));

        if (rdInfo) {
          row.push(rdInfo.uiUrl || '');
          row.push(rdInfo.url || '');
          row.push(rdInfo.owner || '');
        } else {
          row.push('', '', '');
        }
      }

      lines.push(row);
    });

    downloadCsv('table-data.csv', lines, { bom: true });
  }


  showSnackbar(message: string, status: 'info' | 'success' | 'error') {
    this.snackbarMessage = message;
    this.snackbarStatus = status;
    this.snackbarVisible = true;

    if (this.snackbarStatus === 'success') {
      setTimeout(() => this.snackbarVisible = false, 2000);

    }
  }

  onSplitValues(index: number, fullCode: string): void {
    this.marcSearchService.splitByFullCode = fullCode;
    this.prepareFilteredResults();
  }

  onMergeValues() {
    this.marcSearchService.splitByFullCode = '';
    this.prepareFilteredResults();
  }

  onToggleShowFullUrl(show: boolean): void {
    this.marcSearchService.showFullUrl = show;
  }

  private toLeaderAliasKey(field: string): string {
    const lower = field.toLowerCase();
    const dotIdx = field.indexOf('.');
    const suffix = dotIdx >= 0 ? field.substring(dotIdx) : '';
    const mainLower = dotIdx >= 0 ? lower.substring(0, dotIdx) : lower;

    if (
      mainLower === 'ldr' ||
      mainLower === 'leader' ||
      mainLower === 'cf_ldr' ||
      mainLower === 'cf_leader'
    ) {
      return `leader${suffix}`;
    }

    if (mainLower === 'base' || mainLower === 'cf_base') {
      return `base${suffix}`;
    }

    return field;
  }


  private parseRegex(input: string): RegExp | { test: (value: string) => boolean } {
    if (!input) {
      return /.*/;
    }

    const isNegated = input.startsWith('!');
    const rawInput = isNegated ? input.slice(1) : input;

    const escaped = rawInput.replace(/[-[\]/{}()+?.\\^$|]/g, '\\$&');
    const pattern = escaped.replace(/\*/g, '.*');

    const regex = new RegExp(`^${pattern}$`, 'i');

    if (isNegated) {
      return {
        test: (value: string) => !regex.test(value)
      };
    }

    return regex;
  }

  prepareFilteredResults(): void {
    this.marcSearchService.filteredResults = [];

    const normalizeFullCode = (code: string): string => {
      if (!code) return code;
      if (code.endsWith('.')) code = code.slice(0, -1);

      const [rawMain, rawSub] = code.split('.');
      const fc = extractFieldCode(rawMain);

      const isLeader = !!fc && (fc.toUpperCase() === 'LDR' || fc.toUpperCase() === 'LEADER');
      if (isLeader) {
        return rawSub ? `leader.${rawSub}` : `leader.fullValue`;
      }
      const isBase = !!fc && (fc.toUpperCase() === 'BASE');
      if (isBase) {
        return `base.fullValue`;
      }

      const isCF = determineFieldType(fc) === 'cf';
      return isCF && !rawSub ? `${rawMain}.fullValue` : code;
    };

    const rawSplitField = this.marcSearchService.splitByFullCode?.split('.')[0];
    const rawSplitSub = this.marcSearchService.splitByFullCode?.split('.')[1];

    const updatedTableFields = this.marcSearchService.searchedQuery.tableFields
      .map(f => normalizeFullCode(f));


    this.marcSearchService.results.forEach((result, originalIndex) => {
      const regexedValues: Record<string, Array<Record<string, any>>> = {};

      updatedTableFields.forEach((tableFieldFullCode) => {
        // const normFull = normalizeFullCode(tableFieldFullCode);
        const [tableField, tableSubfield] = tableFieldFullCode.split('.');
        const tableFieldType = determineFieldType(extractFieldCode(tableField));

        let fieldValues = result._source?.[tableField];
        if (!Array.isArray(fieldValues)) {
          fieldValues = fieldValues ? [fieldValues] : [];
        }

        if (tableFieldType === 'cf') {
          if (!regexedValues[tableField]) regexedValues[tableField] = [{}];

          fieldValues.forEach((item: any) => {
            const s = (typeof item === 'string') ? item : String(item ?? '');

            if (tableSubfield === 'fullValue') {
              regexedValues[tableField][0]['fullValue'] = s;
            } else if (/^\d+$/.test(tableSubfield)) {
              const idx = parseInt(tableSubfield, 10);
              const ch = (idx >= 0 && idx < s.length) ? s.charAt(idx) : '';
              regexedValues[tableField][0][tableSubfield] = ch;
            } else if (/^\d+-\d+$/.test(tableSubfield)) {
              const [fs, ts] = tableSubfield.split('-');
              let from = parseInt(fs, 10);
              let to = parseInt(ts, 10);
              if (isNaN(from)) from = 0;
              if (isNaN(to)) to = from;
              if (from < 0) from = 0;
              if (to < 0) to = 0;
              const start = Math.min(from, s.length);
              const end = Math.min(to + 1, s.length);
              const sub = end > start ? s.substring(start, end) : '';
              regexedValues[tableField][0][tableSubfield] = sub;
            } else {
              regexedValues[tableField][0][tableSubfield] = s;
            }
          });

        } else {
          // DF – jedna položka pole = jeden objekt (kvůli splitování); hlídáme __idx
          if (!regexedValues[tableField]) regexedValues[tableField] = [];
          fieldValues.forEach((item: any, idx: number) => {
            if (!regexedValues[tableField][idx]) {
              regexedValues[tableField][idx] = { __idx: idx };
            } else if (regexedValues[tableField][idx]['__idx'] === undefined) {
              regexedValues[tableField][idx]['__idx'] = idx;
            }

            if (tableSubfield) {
              const fullKey = `${tableSubfield}_full`;
              const val = (item?.[fullKey] ?? item?.[tableSubfield]);
              if (val !== undefined) {
                regexedValues[tableField][idx][tableSubfield] = String(val ?? '');
              }
            }
          });
        }

        // 2) filtrace regexem na správném klíči
        const regexString = this.columnRegexes[tableFieldFullCode];
        if (regexString) {
          const regex = this.parseRegex(regexString);
          const keyForItem =
            (tableFieldType === 'cf' && tableSubfield === 'fullValue')
              ? 'fullValue'
              : tableSubfield;

          if (keyForItem) {
            regexedValues[tableField].forEach((obj: any) => {
              if (obj[keyForItem] !== undefined) {
                if (!regex.test(obj[keyForItem])) obj[keyForItem] = '';
              }
            });
          }
        }
      });

      // 3) Splitování hodnot
      if (rawSplitField) {
        const splitFieldType = determineFieldType(extractFieldCode(rawSplitField));
        const effectiveSplitSub = rawSplitSub || (splitFieldType === 'cf' ? 'fullValue' : undefined);
        const splitField = rawSplitField;

        const allSplitValues = (regexedValues[splitField] || []) as Array<Record<string, any>>;

        // je na split sloupci aktivní regex?
        const splitRegexKey = effectiveSplitSub ? `${splitField}.${effectiveSplitSub}` : undefined;
        const hasSplitRegex = !!(splitRegexKey && this.columnRegexes[normalizeFullCode(splitRegexKey)]);

        // pokud je aktivní regex, vyhoď opakování, která skončila prázdná
        const filteredSplitValues = hasSplitRegex
          ? allSplitValues.filter(v => (v?.[effectiveSplitSub!] ?? '') !== '')
          : allSplitValues;

        const valuesToRender = filteredSplitValues;

        if (valuesToRender.length > 0) {
          valuesToRender.forEach((splitItem: any) => {
            const splitRow: any = { index: originalIndex };
            const baseIdx: number = typeof splitItem.__idx === 'number' ? splitItem.__idx : 0;

            updatedTableFields.forEach(tableFieldFullCode => {
              const normFull = normalizeFullCode(tableFieldFullCode);
              const [tableField, tableSubfield] = normFull.split('.');
              const keyOut = normFull.replace('.fullValue', '');
              const values = regexedValues[tableField] || [];

              if (tableField === splitField) {
                // stejný field jako split:
                if (effectiveSplitSub && tableSubfield === effectiveSplitSub) {
                  // samotný splitovaný sloupec
                  splitRow[keyOut] = splitItem[effectiveSplitSub] || '';
                } else {
                  // JINÉ podpole stejného DF pole → vezmi párové opakování podle baseIdx
                  const pair = values[baseIdx] || {};
                  splitRow[keyOut] = pair[tableSubfield] || '';
                }
              } else {
                // jiný field → klasicky slouč ' | '
                {
                  const parts = values
                    .map((obj: any) => obj?.[tableSubfield] || '')
                    .filter((s: string) => s !== '');
                  splitRow[keyOut] = parts.length ? parts.join(' | ') : '';
                }

              }
            });

            this.marcSearchService.filteredResults.push(splitRow);
          });

        } else {
          // žádné opakování neprošlo → jeden prázdný řádek
          const emptyRow: any = { index: originalIndex };
          updatedTableFields.forEach(tableFieldFullCode => {
            const normFull = normalizeFullCode(tableFieldFullCode);
            const [tableField, tableSubfield] = normFull.split('.');
            const keyOut = normFull.replace('.fullValue', '');
            const values = regexedValues[tableField] || [];

            if (tableField === splitField) {
              emptyRow[keyOut] = '';
            } else {
              emptyRow[keyOut] = values
                .map((obj: any) => obj?.[tableSubfield] || '')
                .join(' | ');
            }
          });
          this.marcSearchService.filteredResults.push(emptyRow);
        }

      } else {
        // Bez splitu – jeden řádek na záznam
        const newRow: any = { index: originalIndex };
        updatedTableFields.forEach(tableFieldFullCode => {
          const normFull = normalizeFullCode(tableFieldFullCode);
          const [fieldMain, fieldSub] = normFull.split('.');
          const values = regexedValues[fieldMain] || [];
          const keyOut = normFull.replace('.fullValue', '');
          {
            const parts = values
              .map((obj: any) => obj?.[fieldSub] || '')
              .filter((s: string) => s !== '');
            newRow[keyOut] = parts.length ? parts.join(' | ') : '';
          }
        });

        if (Object.values(newRow).some(v => v !== '')) {
          this.marcSearchService.filteredResults.push(newRow);
        }
      }
    });
  }

  getLinksValue(value: string): string[] {
    return (value || '')
      .split('|')
      .map(s => s.trim())
      .filter(Boolean);
  }

  formatLink(link: string): string {
    return link.replace(/\//g, '/\u200B');
  }

  onToggleEditField(field: string): void {
    this.editingField = field;
    this.writingRegex = this.columnRegexes[field] || '';
  }

  confirmRegexChange(field: string): void {
    this.columnRegexes[field] = this.writingRegex;
    this.editingField = null;
    this.prepareFilteredResults();
  }

  cancelRegexChange(): void {
    this.writingRegex = '';
    this.editingField = null;
    this.prepareFilteredResults();

  }

  onClickBack() {
    if (this.marcSearchService.visibleView === 'agg') {
      this.marcSearchService.setVisibleView('search');
    } else {
      this.marcSearchService.setVisibleView(this.marcSearchService.previousView);
    }
  }

  getDisplayedRowCount(): number {
    if (!this.marcSearchService.results.length) {
      return 0;
    }

    if (!this.marcSearchService.splitByFullCode) {
      return this.marcSearchService.results.length;
    }

    const splitField = this.marcSearchService.splitByFullCode.split('.')[0];
    let rowCount = 0;

    this.marcSearchService.results.forEach(result => {
      const fieldValues = result._source[splitField] || [];
      rowCount += Array.isArray(fieldValues) && fieldValues.length > 0 ? fieldValues.length : 1;
    });

    return rowCount;
  }

  toggleTools(idx: number, field: string, ev: MouseEvent): void {
    ev.stopPropagation();

    const th = ev.currentTarget as HTMLElement;

    if (this.openHeaderIndex === idx) {
      this.openHeaderIndex = -1;
      this.openField = '';
      this.lastHeaderThEl = null;
      this.editingField = null;
      return;
    }

    this.openHeaderIndex = idx;
    this.openField = field;
    this.lastHeaderThEl = th;

    this.positionToolsOverlay();
  }


  private positionToolsOverlay(): void {
    if (!this.lastHeaderThEl) return;

    const r = this.lastHeaderThEl.getBoundingClientRect();
    const gap = 8;

    this.toolsPos = {
      left: Math.round(r.left + r.width / 2),
      top: Math.round(r.top - gap)
    };

    this.cdRef.detectChanges();
  }



  @HostListener('document:click', ['$event'])
  handleClick(event: MouseEvent) {
    const el = event.target as HTMLElement;

    if (el.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }

    if (this.openHeaderIndex !== -1 && !el.closest('.tools-overlay')) {
      this.openHeaderIndex = -1;
      this.openField = '';
      this.lastHeaderThEl = null;
      this.editingField = null;
    }
  }


  @HostListener('window:resize')
  onResize() {
    if (this.openHeaderIndex !== -1) this.positionToolsOverlay();
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    if (this.openHeaderIndex !== -1) this.positionToolsOverlay();
  }


  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvents(event: KeyboardEvent) {
    if (this.showSaveQueryDialog) {
      if (event.key === 'Enter') {
        if (!this.queryNameFilled()) return;

        if (this.marcSearchService.activeSavedQueryId) {
          this.updateExistingQuery();
        } else {
          this.saveQueryAsNew();
        }
      }
    }

    const target = event.target as HTMLElement;
    if (target.tagName === 'INPUT') return;

    if (this.marcSearchService.visibleView === 'results' && this.modalOpen) {
      const isPrev = event.key === 'ArrowUp' || event.key === 'ArrowLeft';
      const isNext = event.key === 'ArrowDown' || event.key === 'ArrowRight';

      if (isPrev || isNext) {
        event.preventDefault();
        this.navigateResults(isPrev ? -1 : 1);
      }
    }

    if (event.key === 'Escape') {
      this.closeAnyDialog();
    }
  }

  private navigateResults(direction: number) {
    const currentIndex = this.marcSearchService.getCurrentIndex();
    const newIndex = currentIndex + direction;
    this.onChangeResult(newIndex);
  }

  onChangeResult(newIndex: number) {
    const from = this.marcSearchService.searchFrom();
    const count = this.marcSearchService.filteredResults.length;
    const to = from + count - 1;

    if (newIndex >= from && newIndex <= to) {
      this.marcSearchService.setCurrentIndex(newIndex);

      if (this.modalOpen && this.marcResultComponent) {
        this.marcResultComponent.openModal(newIndex);
      }

      if (this._resultsScroller) {
        const localTargetIndex = newIndex - from;
        const itemSize = 40;

        const itemTop = localTargetIndex * itemSize;
        const itemBottom = itemTop + itemSize;

        const scrollTop = this._resultsScroller.measureScrollOffset('top');
        const viewportHeight = this._resultsScroller.getViewportSize();
        const scrollBottom = scrollTop + viewportHeight;

        if (itemTop < scrollTop) {
          this._resultsScroller.scrollToOffset(itemTop, 'smooth');
        } else if (itemBottom > scrollBottom) {
          this._resultsScroller.scrollToOffset(itemBottom - viewportHeight, 'smooth');
        }
      }
    } else {
      console.log('Index je mimo aktuální stránku');
    }
  }
}
