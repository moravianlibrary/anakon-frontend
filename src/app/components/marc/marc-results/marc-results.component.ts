import { Component, Input } from '@angular/core';
import { MarcSearchService } from '../../../services/marc-search.service';

@Component({
  selector: 'app-marc-results',
  templateUrl: './marc-results.component.html',
  styleUrl: './marc-results.component.scss'
})
export class MarcResultsComponent {

  constructor(
    public marcSearchService: MarcSearchService
  ) { }

  toggleDetails(result: any) {
    result.showDetails = !result.showDetails;
  }
}
