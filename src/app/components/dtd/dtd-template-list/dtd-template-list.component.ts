import { AfterViewChecked, Component } from '@angular/core';
import { map } from 'rxjs';
import { DtdService, DtdDefinition } from '../../../services/dtd.service';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-dtd-template-list',
  templateUrl: './dtd-template-list.component.html',
  styleUrl: './dtd-template-list.component.scss'
})
export class DtdTemplateListComponent implements AfterViewChecked {
  searchInput = '';

  definitions$ = this.dtd.getDefinitions().pipe(
    map(res => (res?.definitions ?? []).sort((a, b) =>
      a.type.localeCompare(b.type, 'cs', { sensitivity: 'base' })
    ))
  );

  constructor(
    private dtd: DtdService,
    private router: Router,
    private translate: TranslateService
  ) { }

  ngAfterViewChecked() {
    const tbody = document.querySelector('.table-body') as HTMLElement;
    const table = document.querySelector('.table') as HTMLElement;
    if (!tbody || !table) return;

    const sbw = tbody.offsetWidth - tbody.clientWidth;
    table.style.setProperty('--sbw', `${sbw || 0}px`);
  }

  onBackToTable(): void {
    this.router.navigate(['/dtd/list']);
  }

  filtered(defs: DtdDefinition[], term: string): DtdDefinition[] {
    const t = (term ?? '').toLowerCase().trim();
    if (!t) return defs;
    return defs.filter(d =>
      d.type.toLowerCase().includes(t) ||
      (d.description ?? '').toLowerCase().includes(t) ||
      (d.inputs ?? []).some(i => i.name.toLowerCase().includes(t))
    );
  }

  paramsList(d: DtdDefinition): string {
    const names = (d.inputs ?? []).map(i => i.name).filter(Boolean);
    if (names.length) {
      return names.join(', ');
    }
    return this.translate.instant('dtdTemplateList.params.none');
  }

}
