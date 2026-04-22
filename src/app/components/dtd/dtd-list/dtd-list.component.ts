import { Component, HostListener } from '@angular/core';
import { Dtd, DtdService } from '../../../services/dtd.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-dtd-list',
  templateUrl: './dtd-list.component.html',
  styleUrl: './dtd-list.component.scss'
})
export class DtdListComponent {
  dtds$ = this.dtd.getMyDtds();
  searchInput = '';

  showDeleteDtdDialog = false;
  selectedDtd: Dtd | null = null;
  deleting = false;

  constructor(private dtd: DtdService, private router: Router) { }

  filtered(d: Dtd[], term: string) {
    term = term.toLowerCase();
    return d.filter(x =>
      x.type.toLowerCase().includes(term) ||
      (x.created ?? '').toLowerCase().includes(term) ||
      (x.status ?? '').toLowerCase().includes(term)
    );
  }

  goNew() { this.router.navigate(['/dtd/new']); }
  open(id: string) { this.router.navigate(['/dtd/list', id]); }

  /** otevře potvrzovací dialog */
  openDeleteDialog(evt: Event, d: Dtd) {
    evt.stopPropagation();
    this.selectedDtd = d;
    this.showDeleteDtdDialog = true;
  }

  /** potvrzení mazání */
  confirmDelete() {
    if (!this.selectedDtd) return;
    this.deleting = true;
    this.dtd.deleteDtd(this.selectedDtd.id).subscribe({
      next: () => {
        this.dtds$ = this.dtd.getMyDtds();  // refresh
        this.deleting = false;
        this.closeAnyDialog();
      },
      error: () => {
        this.deleting = false;
        alert('Dotaz se nepodařilo odstranit. Zkuste to prosím znovu.');
      }
    });
  }

  closeAnyDialog() {
    this.showDeleteDtdDialog = false;
    this.selectedDtd = null;
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closeAnyDialog();
    }
  }
}
