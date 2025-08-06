import { Component } from '@angular/core';
import { DtdService } from '../../../services/dtd.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-dtd-template-run',
  templateUrl: './dtd-template-run.component.html',
  styleUrl: './dtd-template-run.component.scss'
})
export class DtdTemplateRunComponent {
  code = this.route.snapshot.paramMap.get('code')!;
  maxDurationInput: number = 60;
  failureStrategy: string = 'can';

  constructor(
    private dtd: DtdService,
    private router: Router,
    private route: ActivatedRoute) { }

  run() {
    const body = {
      type: this.code,
      input_data: {
        "max_duration": this.maxDurationInput,
        "failure_strategy": this.failureStrategy
      }
    };
    this.dtd.createDtd(body).subscribe(() => this.router.navigate(['/dtd']));
  }

  onBackToTemplateList() {
    this.router.navigate(['/dtd/new']);

  }
}