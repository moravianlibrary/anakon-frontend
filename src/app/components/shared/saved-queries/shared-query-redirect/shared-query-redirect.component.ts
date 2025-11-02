import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SaveQueryService } from '../../../../services/save-query.service';
import { MarcSearchService } from '../../../../services/marc-search.service';
import { KrameriusSearchService } from '../../../../services/kramerius-search.service';


@Component({ selector: 'app-shared-query-redirect', template: '' })
export class SharedQueryRedirectComponent implements OnInit {
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private repo: SaveQueryService,
    private marc: MarcSearchService,
    private kram: KrameriusSearchService
  ) { }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.repo.getQueryById(id).subscribe({
      next: (res) => {
        if (res.type === 'marc') {
          this.router.navigate(['/marc/search']).then(() => {
            (this.marc as any).setQueryFromTemplate?.(res.query) ?? this.marc.processSelectedQuery(res.query);
          });
        } else if (res.type === 'kramerius') {
          this.router.navigate(['/kramerius/search']).then(() => {
            this.kram.processSelectedQuery(res.query);
          });
        } else {
          alert('Typ dotazu nelze rozpoznat.');
          this.router.navigate(['/']);
        }
      },
      error: () => {
        alert('Sdílený dotaz nebyl nalezen (nebo byl odstraněn).');
        this.router.navigate(['/']);
      }
    });
  }
}
