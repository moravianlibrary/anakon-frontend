import { Component, HostListener, OnInit } from '@angular/core';
import { MARCQuery } from '../../../models/marc-query.model';
import { ApiService } from '../../../services/api.service';
import { Subscription, catchError, of, switchMap, tap } from 'rxjs';
import { MarcSearchService } from '../../../services/marc-search.service';
import { Router } from '@angular/router';


@Component({
  selector: 'app-marc-templates',
  templateUrl: './marc-templates.component.html',
  styleUrl: './marc-templates.component.scss'
})
export class MarcTemplatesComponent implements OnInit {


  templates: MARCQuery[] = [];
  sortedTemplates: MARCQuery[] = [];

  sortingColumn: string | null = null;;
  sortingDirection: string | null = null;

  templateSearchInputTerm: string;
  selectedTemplate: MARCQuery | undefined;

  editingTemplateName: string = '';

  showArchiveConfirmationDialog: boolean = false;
  showLoadingDialog: boolean = false;
  showChangeNameInput: boolean = false;

  // filterArchived: string = "Aktivní";
  // filterArchivedOptions = ["Archivovaní", "Aktivní", "Všichni"];

  constructor(
    private api: ApiService,
    public marcSearchService: MarcSearchService,
    private router: Router) { }

  ngOnInit(): void {
    this.loadTemplates();
    this.sortingColumn = localStorage.getItem('tempSortingCol');
    this.sortingDirection = localStorage.getItem('tempSortingDir');
  }

  loadTemplates() {
    this.api.getSavedQueries().subscribe((templates) => {
      this.templates = MARCQuery.fromJsonArray(templates);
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

  editTemplateNameClicked(template: MARCQuery) {
    // this.selectedTemplate = this.marcSearchService.deepCopyQuery(template);
    // this.editingTemplateName = this.selectedTemplate.label;
    this.showChangeNameInput = true;
  }

  changeTemplateNameClicked() {
    if (this.selectedTemplate) {
      // const requestTemplate = this.marcSearchService.deepCopyQuery(this.selectedTemplate);
      // this.selectedTemplate = undefined;
      // const queryCopy = {
      //   name: requestTemplate.label,
      //   query: {
      //     ...requestTemplate
      //   }
      // };
      // this.api.updateUserQuery(this.editingTemplateName, JSON.stringify(queryCopy), requestTemplate.id).subscribe({
      //   next: (response) => {
      //     this.updateTemplateLabel(requestTemplate.id, this.editingTemplateName);
      //   },
      //   error: (error) => {
      //     this.handleUpdateError(error);
      //   }
      // })
    }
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

  onDeleteTemplateClicked(template: MARCQuery) {
    this.closeAnyDialog();
    // this.selectedTemplate = this.marcSearchService.deepCopyQuery(template);
    this.showArchiveConfirmationDialog = true;

  }

  deleteTemplate() {
    this.showArchiveConfirmationDialog = false;
    this.showLoadingDialog = true;
    if (this.selectedTemplate) {
      // const requestTemplate = this.marcSearchService.deepCopyQuery(this.selectedTemplate);
      this.selectedTemplate = undefined;

      // this.api.deleteUserQuery(requestTemplate.id).pipe(
      //   tap(() => {
      //     this.showLoadingDialog = false;

      //     this.templates = this.templates.filter(template => template.id !== requestTemplate.id);
      //     this.sortedTemplates = this.sortedTemplates.filter(template => template.id !== requestTemplate.id);
      //   }),
      //   catchError((error) => {
      //     this.showLoadingDialog = false;
      //     this.handleDeleteError(error);
      //     return of(null);
      //   })
      // ).subscribe();
    }
  }

  onOpenTemplateClicked(template: MARCQuery) {
    this.router.navigate(['/', 'marc']).then(() => {
      this.marcSearchService.getSavedQueries().subscribe(() => {
        // this.marcSearchService.selectSavedQuery(template.id);
      });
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

  // selectArchivedOption(option: string) {
  //   this.filterArchived = option;
  //   this.filterByArchived();
  // }

  // filterByArchived() {
  //   if (this.filterArchived === 'Archivovaní') {
  //     this.sortedTemplates = this.templates.filter((template) =>
  //       template.archived
  //     );
  //   }
  //   else if (this.filterArchived === 'Aktivní') {
  //     this.sortedTemplates = this.templates.filter((template) =>
  //       !template.archived
  //     );
  //   }
  //   else if (this.filterArchived === 'Všichni') {
  //     this.sortedTemplates = this.templates;
  //   }
  //   this.sort();
  // }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (!clickedElement.classList.contains('data') && !clickedElement.closest('.data')) {
      this.showChangeNameInput = false;
    }
  }

}