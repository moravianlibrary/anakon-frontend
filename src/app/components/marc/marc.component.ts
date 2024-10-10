import { Component, OnInit } from '@angular/core';
import { MarcSearchService } from '../../services/marc-search.service';

@Component({
  selector: 'app-marc',
  templateUrl: './marc.component.html',
  styleUrl: './marc.component.scss'
})
export class MarcComponent implements OnInit {

  constructor(public marcSearchService: MarcSearchService
  ) { }

  ngOnInit(): void {
    this.marcSearchService.getSavedQueries();
  }
}
