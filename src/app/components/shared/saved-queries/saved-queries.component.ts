
import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, catchError, map, of, switchMap, tap } from 'rxjs';
import { PersistedQuery, QueryType, SavedQueriesFacade } from '../../../services/saved-queries-facade.service';
import { MarcSearchService } from '../../../services/marc-search.service';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusQuery } from '../../../models/kramerius-query.model';
import { MARCQuery } from '../../../models/marc-query.model';
import { TranslateService } from '@ngx-translate/core';

type AnyQuery = MARCQuery | KrameriusQuery;

@Component({
  selector: 'app-saved-queries',
  templateUrl: './saved-queries.component.html',
  styleUrl: './saved-queries.component.scss'
})
export class SavedQueriesComponent implements OnInit, OnDestroy {
  type!: QueryType;

  templates: PersistedQuery<AnyQuery>[] = [];
  sortedTemplates: PersistedQuery<AnyQuery>[] = [];

  loading = true;

  snackBarVisible = false;
  snackBarMessage = '';

  sortingColumn: 'name' | 'created' | 'lastModified' = 'lastModified';
  sortingDirection: 'asc' | 'desc' = 'desc';

  templateSearchInputTerm = '';
  selectedTemplate?: PersistedQuery<AnyQuery>;

  editingTemplateName = '';

  showDeleteConfirmationDialog = false;
  showEditDialog = false;
  showLoadingDialog = false;
  showShareDialog = false;

  shareUrl = '';

  private sub?: Subscription;

  // Přidat do vlastností třídy:
  showPreviewPanel = false;
  previewTemplate?: PersistedQuery<AnyQuery>;



  constructor(
    private savedQueriesFacade: SavedQueriesFacade,
    private router: Router,
    private route: ActivatedRoute,
    private marcSearchService: MarcSearchService,
    private krameriusSearchService: KrameriusSearchService,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.sub = this.route.data.pipe(
      map(d => d['type'] as QueryType),
      tap(type => {
        this.type = type;
        this.savedQueriesFacade.load().subscribe();
        const pfx = `tpl_${type}_`;
        this.sortingColumn = (localStorage.getItem(pfx + 'col') as any) ?? 'lastModified';
        this.sortingDirection = (localStorage.getItem(pfx + 'dir') as any) ?? 'desc';
      }),
      switchMap(type => this.savedQueriesFacade.savedQueries$(type))
    )
      .subscribe(list => {
        this.templates = [...list];
        this.sortedTemplates = [...list];
        this.sort();
        this.loading = false;
      });
  }


  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }


  // Původní metoda onOpenTemplateClicked se přejmenuje a upraví se její funkčnost
  onRowClicked(tpl: PersistedQuery<AnyQuery>) {
    this.previewTemplate = tpl;
    this.showPreviewPanel = true;
  }

  executeSearchFromPreview(tpl: PersistedQuery<AnyQuery>) {
    this.showPreviewPanel = false;
    this.navigateToSearchWithSavedId(tpl);
  }

  onOpenTemplateClicked(tpl: PersistedQuery<AnyQuery>) {
    this.navigateToSearchWithSavedId(tpl);
  }

  private navigateToSearchWithSavedId(tpl: PersistedQuery<AnyQuery>) {
    const route = this.isMarcType() ? '/marc/search' : '/kramerius/search';

    this.router.navigate([route], { queryParams: { saved: tpl.id } }).then(() => {

      if (this.isMarcType()) {
        this.marcSearchService.activeSavedQueryId = tpl.id;
        this.marcSearchService.activeSavedQueryLabel = tpl.label;

        if ((this.marcSearchService as any).setQueryFromTemplate) {
          (this.marcSearchService as any).setQueryFromTemplate(tpl.query);
        } else {
          this.marcSearchService.processSelectedQuery(tpl.query as MARCQuery);
        }
      } else {
        this.krameriusSearchService.activeSavedQueryId = tpl.id;
        this.krameriusSearchService.activeSavedQueryLabel = tpl.label;
        this.krameriusSearchService.processSelectedQuery(tpl.query as KrameriusQuery);
      }

    });
  }

  closeSnackBar() {
    this.snackBarVisible = false;
    this.snackBarMessage = '';
  }

  changeSorting(column: 'name' | 'created' | 'lastModified') {
    if (!this.sortingDirection) {
      this.sortingDirection = 'desc';
    } else if (column === this.sortingColumn) {
      this.sortingDirection = this.sortingDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortingDirection = 'asc';
    }

    const keyPfx = `tpl_${this.type}_`;
    localStorage.setItem(keyPfx + 'col', column);
    localStorage.setItem(keyPfx + 'dir', this.sortingDirection);
    this.sortingColumn = column;
    this.sort();
  }

  private sort() {
    if (this.sortingColumn === 'name') this.sortByName();
    else if (this.sortingColumn === 'created') this.sortByCreated();
    else if (this.sortingColumn === 'lastModified') this.sortByLastModified();
  }

  private sortByName() {
    const asc = this.sortingDirection === 'asc';
    this.sortedTemplates = [...this.sortedTemplates].sort((a, b) =>
      asc ? a.label.localeCompare(b.label) : b.label.localeCompare(a.label)
    );
  }
  private sortByCreated() {
    const asc = this.sortingDirection === 'asc';
    this.sortedTemplates = [...this.sortedTemplates].sort((a, b) =>
      asc
        ? new Date(a.created).getTime() - new Date(b.created).getTime()
        : new Date(b.created).getTime() - new Date(a.created).getTime()
    );
  }
  private sortByLastModified() {
    const asc = this.sortingDirection === 'asc';
    this.sortedTemplates = [...this.sortedTemplates].sort((a, b) =>
      asc
        ? new Date(a.lastModified).getTime() - new Date(b.lastModified).getTime()
        : new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime()
    );
  }

  trackById = (_: number, item: PersistedQuery<AnyQuery>) => item.id;

  selectAll(ev: any) { ev.target.select(); }
  closeAnyDialog() {
    this.showDeleteConfirmationDialog = false;
    this.showEditDialog = false;
    this.showShareDialog = false;
  }

  editTemplateNameClicked(tpl: PersistedQuery<AnyQuery>) {
    this.selectedTemplate = tpl;
    this.editingTemplateName = this.isHistoryType() ? '' : tpl.label;
    this.showEditDialog = true;
  }

  changeTemplateName() {
    if (!this.selectedTemplate) return;

    const newLabel = this.editingTemplateName.trim();
    if (!newLabel) return;

    if (this.isHistoryType()) {
      const targetType = this.baseSavedType();
      const query = this.selectedTemplate.query;

      this.savedQueriesFacade.save(newLabel, targetType, query as any).subscribe({
        next: () => {
          this.closeAnyDialog();
          this.selectedTemplate = undefined;
        },
        error: (error) => this.handleUpdateError(error)
      });

      return;
    }

    const id = this.selectedTemplate.id;

    this.savedQueriesFacade.update(id, newLabel, this.type, this.selectedTemplate.query as any).subscribe({
      next: () => {
        this.closeAnyDialog();
        this.selectedTemplate = undefined;
      },
      error: (error) => this.handleUpdateError(error)
    });
  }



  onDeleteTemplateClicked(tpl: PersistedQuery<AnyQuery>) {
    this.closeAnyDialog();
    this.selectedTemplate = tpl;
    this.showDeleteConfirmationDialog = true;
  }

  deleteTemplate() {
    this.showDeleteConfirmationDialog = false;
    this.showLoadingDialog = true;

    if (!this.selectedTemplate) { this.showLoadingDialog = false; return; }
    const id = this.selectedTemplate.id;
    this.selectedTemplate = undefined;

    this.savedQueriesFacade.delete(id).pipe(
      tap(() => this.showLoadingDialog = false),
      catchError(err => {
        this.showLoadingDialog = false;
        this.handleDeleteError(err);
        return of(null);
      })
    ).subscribe();
  }

  private isMarcType(): boolean {
    return (this.type || '').startsWith('marc');
  }

  private isHistoryType(): boolean {
    return (this.type || '').endsWith('-history');
  }

  private baseSavedType(): QueryType {
    return this.isMarcType() ? 'marc' : 'kramerius';
  }



  navigatePreview(direction: number) {
    if (!this.sortedTemplates || this.sortedTemplates.length === 0 || !this.previewTemplate) return;

    const currentIndex = this.sortedTemplates.findIndex(t => t.id === this.previewTemplate!.id);
    let newIndex = currentIndex + direction;

    if (newIndex < 0) newIndex = 0;
    if (newIndex >= this.sortedTemplates.length) newIndex = this.sortedTemplates.length - 1;

    this.previewTemplate = this.sortedTemplates[newIndex];
  }




  openShareDialog(tpl: PersistedQuery<AnyQuery>) {
    this.selectedTemplate = tpl;
    this.shareUrl = `${window.location.origin}/q/${tpl.id}`;
    this.showShareDialog = true;
  }

  copyShareUrl() {
    if (!this.shareUrl) return;
    navigator.clipboard.writeText(this.shareUrl).then(() => {
      this.snackBarMessage = this.translate.instant('savedQueries.copy_success');
      this.snackBarVisible = true;
      setTimeout(() => this.closeSnackBar(), 2000);
    });
  }

  onTemplateSearchInputChange() {
    const term = (this.templateSearchInputTerm || '').toLowerCase();
    this.sortedTemplates = !term
      ? this.templates
      : this.templates.filter(t => t.label.toLowerCase().includes(term));
    this.sort();
  }

  private handleDeleteError(error: any): void {
    let key = 'savedQueries.delete_error_default';

    switch (error?.status) {
      case 403:
        key = 'savedQueries.delete_error_403';
        break;
      case 404:
        key = 'savedQueries.delete_error_404';
        break;
      case 500:
        key = 'savedQueries.delete_error_500';
        break;
    }

    alert(this.translate.instant(key));
    console.error('Delete error:', error);
  }

  private handleUpdateError(error: any): void {
    let key = 'savedQueries.update_error_default';

    switch (error?.status) {
      case 400:
        key = 'savedQueries.update_error_400';
        break;
      case 403:
        key = 'savedQueries.update_error_403';
        break;
      case 404:
        key = 'savedQueries.update_error_404';
        break;
      case 500:
        key = 'savedQueries.update_error_500';
        break;
    }

    alert(this.translate.instant(key));
    console.error('Update error:', error);
  }


  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closeAnyDialog();
      this.showPreviewPanel = false;
    }

    if (this.showPreviewPanel) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.navigatePreview(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.navigatePreview(-1);
      }
    }
  }

}
