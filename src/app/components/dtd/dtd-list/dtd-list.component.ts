import { Component } from '@angular/core';
import { map } from 'rxjs';
import { Dtd, DtdService } from '../../../services/dtd.service';
import { Router } from '@angular/router';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'app-dtd-list',
  templateUrl: './dtd-list.component.html',
  styleUrl: './dtd-list.component.scss'
})
export class DtdListComponent {
  dtds$ = this.dtd.getMyDtds().pipe(map(r => r.dtds));
  searchInput: string = '';

  constructor(private dtd: DtdService, private router: Router) { }

  filtered(d: Dtd[], term: string) {
    term = term.toLowerCase();
    return d.filter(x =>
      x.type.toLowerCase().includes(term) ||
      (x.created ?? '').includes(term));
  }

  goNew() { this.router.navigate(['/dtd/new']); }
  open(id: string) { this.router.navigate(['/dtd/list', id]); }
  del(evt: Event, id: string) {
    evt.stopPropagation();
    this.dtd.deleteDtd(id).subscribe(() => this.dtds$ = this.dtd.getMyDtds().pipe(map(r => r.dtds)));
  }
}