import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, catchError, of } from 'rxjs';
import { Dtd, DtdService } from '../../../services/dtd.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-dtd-detail',
  templateUrl: './dtd-detail.component.html',
  styleUrl: './dtd-detail.component.scss'
})
export class DtdDetailComponent implements OnInit, OnDestroy {
  id = this.route.snapshot.paramMap.get('id')!;

  dtd?: Dtd;
  log?: string;

  private sub = new Subscription();

  constructor(
    private dtdService: DtdService,
    private route: ActivatedRoute,
    private router: Router) { }

  ngOnInit(): void {
    /* detail dotazu */
    this.sub.add(
      this.dtdService.getDtd(this.id).subscribe(res => this.dtd = res)
    );

    /* log (může chybět) */
    this.sub.add(
      this.dtdService.getDtdLog(this.id)
        .subscribe(txt => this.log = txt,
          () => this.log = undefined)   // 404 log neexistuje
    );
  }

  onBackToTable(): void {
    this.router.navigate(['/dtd/list']);   // → /dtd/list
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();   // úklid
  }

  download(): void {
    window.open(`${this.dtdService['base']}/dtds/${this.id}/result`, '_blank');
  }
}