import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { ApiService } from '../../../services/api.service';
import { Subscription, catchError, filter, of, switchMap, take, tap } from 'rxjs';
import { Router } from '@angular/router';
import { KrameriusQuery } from '../../../models/kramerius-query.model';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';

@Component({
  selector: 'app-kramerius-templates',
  templateUrl: './kramerius-templates.component.html',
  styleUrl: './kramerius-templates.component.scss'
})
export class KrameriusTemplatesComponent implements OnInit, OnDestroy {

  templates: KrameriusQuery[] = [];
  sortedTemplates: KrameriusQuery[] = [];

  sortingColumn: string | null = null;;
  sortingDirection: string | null = null;

  templateSearchInputTerm: string;
  selectedTemplate: KrameriusQuery | undefined;

  editingTemplateName: string = '';

  showArchiveConfirmationDialog: boolean = false;
  showLoadingDialog: boolean = false;
  showChangeNameInput: boolean = false;

  private sub!: Subscription;

  constructor(
    private api: ApiService,
    public krameriusSearchService: KrameriusSearchService,
    private router: Router) { }

  ngOnInit(): void {
    this.sortingColumn = localStorage.getItem('tempSortingCol') ?? 'lastModified';
    this.sortingDirection = localStorage.getItem('tempSortingDir') ?? 'desc';

    this.krameriusSearchService.refreshSavedKrameriusQueries().subscribe();

    this.sub = this.krameriusSearchService.savedQueries$
      .subscribe(list => {
        this.templates = [...list];
        this.sortedTemplates = [...list];
        this.sort();
      });
  }


  loadTemplates() {
    this.krameriusSearchService.getSavedKrameriusQueries().subscribe((templates) => {
      console.log(templates);

      this.templates = KrameriusQuery.fromJsonArray(templates);
      this.sortedTemplates = this.templates;
      this.sort();
    });
  }

  changeSorting(column: string) {
    if (this.sortingDirection === undefined) {
      this.sortingDirection = 'desc';
    }
    else {
      if (column === this.sortingColumn) {
        if (this.sortingDirection === 'asc') {
          this.sortingDirection = 'desc';
        }
        else {
          this.sortingDirection = 'asc';
        }
      }
      else {
        this.sortingDirection = 'asc';
      }
    }

    localStorage.setItem('tempSortingCol', column);
    localStorage.setItem('tempSortingDir', this.sortingDirection);
    this.sortingColumn = column;
    this.sort();
  }

  sort() {
    if (this.sortingColumn === "name") {
      this.sortByName();
    }
    else if (this.sortingColumn === "created") {
      this.sortByCreated();
    }
    else if (this.sortingColumn === "lastModified") {
      this.sortByLastModified();
    }
    else {
      this.changeSorting('lastModified');
    }
  }

  sortByName() {
    if (this.sortingDirection === 'asc') {
      this.sortedTemplates = [...this.sortedTemplates].sort((a, b) => a.label.localeCompare(b.label));
    } else if (this.sortingDirection === 'desc') {
      this.sortedTemplates = [...this.sortedTemplates].sort((a, b) => b.label.localeCompare(a.label));
    }
  }

  sortByCreated() {
    if (this.sortingDirection === 'asc') {
      this.sortedTemplates = [...this.sortedTemplates].sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime());
    } else if (this.sortingDirection === 'desc') {
      this.sortedTemplates = [...this.sortedTemplates].sort((a, b) => new Date(a.created).getTime() - new Date(b.created).getTime());
    }
  }

  sortByLastModified() {
    if (this.sortingDirection === 'asc') {
      this.sortedTemplates = [...this.sortedTemplates].sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
    } else if (this.sortingDirection === 'desc') {
      this.sortedTemplates = [...this.sortedTemplates].sort((a, b) => new Date(a.lastModified).getTime() - new Date(b.lastModified).getTime());
    }
  }

  arraysEqual(a: string[], b: string[]): boolean {
    return a.length === b.length && a.every((val, index) => val === b[index]);
  }

  selectAll(event: any) {
    event.target.select();
  }


  closeAnyDialog() {
    this.showArchiveConfirmationDialog = false;
  }

  editTemplateNameClicked(template: KrameriusQuery) {
    this.selectedTemplate = this.krameriusSearchService.deepCopyQuery(template);
    this.editingTemplateName = this.selectedTemplate.label;
    this.showChangeNameInput = true;
  }

  changeTemplateNameClicked() {
    if (!this.selectedTemplate) return;

    const requestTemplate = this.krameriusSearchService.deepCopyQuery(this.selectedTemplate);
    const id = requestTemplate.id;
    const newLabel = this.editingTemplateName.trim();
    this.selectedTemplate = undefined;

    this.api.updateQuery(id, newLabel, 'kramerius', requestTemplate).subscribe({
      next: (res: any) => {
        this.showChangeNameInput = false;

        if (res && res.id) {
          // server vrátil aktuální stav → upsert
          this.krameriusSearchService.addSavedQueryFromServer(res);
        } else {
          // fallback: jen lokálně uprav label
          this.krameriusSearchService.updateSavedQueryLabel(id, newLabel);
        }
      },
      error: (error) => this.handleUpdateError(error)
    });
  }



  private updateTemplateLabel(templateId: string, newLabel: string) {
    const templateInList = this.templates.find(template => template.id === templateId);
    if (templateInList) {
      templateInList.label = newLabel;
    }

    const sortedTemplateInList = this.sortedTemplates.find(template => template.id === templateId);
    if (sortedTemplateInList) {
      sortedTemplateInList.label = newLabel;
    }
  }

  onDeleteTemplateClicked(template: KrameriusQuery) {
    this.closeAnyDialog();
    this.selectedTemplate = this.krameriusSearchService.deepCopyQuery(template);
    this.showArchiveConfirmationDialog = true;

  }

  deleteTemplate() {
    this.showArchiveConfirmationDialog = false;
    this.showLoadingDialog = true;
    if (this.selectedTemplate) {
      const requestTemplate = this.krameriusSearchService.deepCopyQuery(this.selectedTemplate);
      this.selectedTemplate = undefined;

      this.api.deleteQuery(requestTemplate.id).pipe(
        tap(() => {
          this.showLoadingDialog = false;

          this.krameriusSearchService.removeSavedQueryById(requestTemplate.id);
        }),
        catchError((error) => {
          this.showLoadingDialog = false;
          this.handleDeleteError(error);
          return of(null);
        })
      ).subscribe();

    }
  }



  onOpenTemplateClicked(tpl: KrameriusQuery) {
    this.router.navigate(['/kramerius/search']).then(() => {
      this.krameriusSearchService.setQueryFromTemplate(tpl);
    });
  }


  private handleDeleteError(error: any): void {
    switch (error.status) {
      case 403:
        console.error("Invalid or missing credentials, or insufficient permissions:", error.message);
        alert("Nemáte oprávnění smazat tento dotaz. Ujistěte se, že máte správný přístup.");
        break;

      case 404:
        console.error("User query not found:", error.message);
        alert("Dotaz nebyl nalezen. Možná byl již smazán.");
        break;

      case 500:
        console.error("Internal server error:", error.message);
        alert("Nastala interní chyba serveru. Zkuste to prosím později.");
        break;

      default:
        console.error("Unknown error occurred:", error.message);
        alert("Nastala neočekávaná chyba. Kontaktujte podporu.");
        break;
    }
  }

  private handleUpdateError(error: any): void {
    switch (error.status) {
      case 400:
        console.error("Invalid request body:", error.message);
        alert("Nesprávná data pro aktualizaci. Zkontrolujte prosím vstupní hodnoty.");
        break;

      case 403:
        console.error("Invalid or missing credentials, or insufficient permissions:", error.message);
        alert("Nemáte oprávnění aktualizovat tento dotaz. Ujistěte se, že máte správný přístup.");
        break;

      case 404:
        console.error("User query not found:", error.message);
        alert("Dotaz nebyl nalezen. Možná byl již smazán.");
        break;

      case 500:
        console.error("Internal server error:", error.message);
        alert("Nastala interní chyba serveru. Zkuste to prosím později.");
        break;

      default:
        console.error("Unknown error occurred:", error.message);
        alert("Nastala neočekávaná chyba. Kontaktujte podporu.");
        break;
    }
  }

  onTemplateSearchInputChange() {
    if (this.templateSearchInputTerm === '') {
      this.sortedTemplates = this.templates;
      this.sort();
    }
    else {
      this.filterByTemplateSearchInput(this.templateSearchInputTerm);
    }
  }


  filterByTemplateSearchInput(input: string) {
    const lowercasedInput = input.toLowerCase();
    this.sortedTemplates = this.templates.filter((template) =>
      template.label.toLowerCase().includes(lowercasedInput)
    );
    this.sort();
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (!clickedElement.classList.contains('data') && !clickedElement.closest('.data')) {
      this.showChangeNameInput = false;
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

}