import { AfterViewChecked, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { Dtd, DtdService } from '../../../services/dtd.service';
import { Router } from '@angular/router';
import { Observable, Subject, interval, merge } from 'rxjs';
import { shareReplay, startWith, switchMap, takeUntil } from 'rxjs/operators';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-dtd-list',
  templateUrl: './dtd-list.component.html',
  styleUrl: './dtd-list.component.scss'
})
export class DtdListComponent implements OnInit, OnDestroy, AfterViewChecked {

  dtds$!: Observable<Dtd[]>;
  searchInput = '';

  showDeleteDtdDialog = false;
  showKillDtdDialog = false;

  showLoadingDialog = false;
  loadingInProgress = false;
  loadingMessage = '';
  loadingIsError = false;

  selectedDtd: Dtd | null = null;
  deleting = false;
  killing = false;

  private destroy$ = new Subject<void>();

  private manualRefresh$ = new Subject<void>();

  constructor(
    private dtd: DtdService,
    private router: Router,
    private translate: TranslateService
  ) { }


  ngOnInit(): void {
    this.dtds$ = merge(
      this.manualRefresh$.pipe(startWith(void 0)),
      interval(15000)
    ).pipe(
      switchMap(() => this.dtd.getMyDtds()),
      takeUntil(this.destroy$),
      shareReplay(1)
    );
  }

  ngAfterViewChecked() {
    const tbody = document.querySelector('.table-body') as HTMLElement;
    const table = document.querySelector('.table') as HTMLElement;
    if (!tbody || !table) return;

    const sbw = tbody.offsetWidth - tbody.clientWidth;
    table.style.setProperty('--sbw', `${sbw || 0}px`);
  }



  filtered(d: Dtd[], term: string) {
    term = term.toLowerCase();

    return d.filter(x => {
      const params = this.formatParams((x as any).input_data).toLowerCase();

      return (
        x.type.toLowerCase().includes(term) ||
        (x.created ?? '').toLowerCase().includes(term) ||
        (x.status ?? '').toLowerCase().includes(term) ||
        params.includes(term)
      );
    });
  }


  goNew() { this.router.navigate(['/dtd/new']); }
  open(id: string) { this.router.navigate(['/dtd/list', id]); }


  openDeleteDialog(evt: Event, d: Dtd) {
    evt.stopPropagation();
    this.selectedDtd = d;
    this.showDeleteDtdDialog = true;
  }

  openKillDialog(evt: Event, d: Dtd) {
    evt.stopPropagation();
    this.selectedDtd = d;
    this.showKillDtdDialog = true;
  }

  formatParams(inputData: any): string {
    if (!inputData || typeof inputData !== 'object') return '-';

    const rawValues = Object.values(inputData)
      .flatMap((v: any) => {
        if (v === null || v === undefined) return [];
        if (Array.isArray(v)) {
          if (!v.length) return [];
          return [v.map(x => String(x)).join(', ')];
        }
        if (typeof v === 'object') {
          return [JSON.stringify(v)];
        }
        const s = String(v).trim();
        return s ? [s] : [];
      });

    const isHttp = (s: string) => s.trim().toLowerCase().startsWith('http');

    const nonHttp = rawValues.filter(v => !isHttp(v));
    const http = rawValues.filter(v => isHttp(v));

    const result = [...nonHttp, ...http].join('; ');
    return result || '-';
  }

  checkTextOverflow(element: HTMLElement): boolean {
    if (!element) return false;
    return element.scrollWidth > element.clientWidth;
  }


  confirmDelete() {
    if (!this.selectedDtd) return;

    this.showDeleteDtdDialog = false;

    this.showLoadingDialog = true;
    this.loadingInProgress = true;
    this.loadingIsError = false;
    this.loadingMessage = this.translate.instant('dtdList.loading.deleting');

    this.dtd.deleteDtd(this.selectedDtd.id).subscribe({
      next: () => {
        this.loadingInProgress = false;
        this.loadingIsError = false;
        this.loadingMessage = this.translate.instant('dtdList.loading.delete_success');

        this.triggerRefresh();

        setTimeout(() => {
          this.closeLoadingDialog();
        }, 5000);
      },
      error: () => {
        this.loadingInProgress = false;
        this.loadingIsError = true;
        this.loadingMessage = this.translate.instant('dtdList.loading.delete_error');

        this.triggerRefresh();

        setTimeout(() => {
          this.closeLoadingDialog();
        }, 2500);
      }
    });
  }


  confirmKill() {
    if (!this.selectedDtd) return;

    this.showKillDtdDialog = false;

    this.showLoadingDialog = true;
    this.loadingInProgress = true;
    this.loadingIsError = false;
    this.loadingMessage = this.translate.instant('dtdList.loading.killing');

    this.dtd.killDtd(this.selectedDtd.id).subscribe({
      next: () => {
        this.loadingInProgress = false;
        this.loadingIsError = false;
        this.loadingMessage = this.translate.instant('dtdList.loading.kill_success');

        this.triggerRefresh();

        setTimeout(() => {
          this.closeLoadingDialog();
        }, 5000);
      },
      error: () => {
        this.loadingInProgress = false;
        this.loadingIsError = true;
        this.loadingMessage = this.translate.instant('dtdList.loading.kill_error');

        this.triggerRefresh();

        setTimeout(() => {
          this.closeLoadingDialog();
        }, 2500);
      }
    });
  }

  private triggerRefresh() {
    this.manualRefresh$.next();
  }

  closeAnyDialog() {
    this.showDeleteDtdDialog = false;
    this.showKillDtdDialog = false;
    this.selectedDtd = null;
    this.closeLoadingDialog();
  }

  private closeLoadingDialog() {
    this.showLoadingDialog = false;
    this.loadingInProgress = false;
    this.loadingMessage = '';
    this.loadingIsError = false;
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closeAnyDialog();
    }
  }


  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
