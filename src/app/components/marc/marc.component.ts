import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { MarcSearchService } from '../../services/marc-search.service';

@Component({
  selector: 'app-marc',
  templateUrl: './marc.component.html',
  styleUrl: './marc.component.scss'
})
export class MarcComponent implements OnInit {
  @ViewChild('resultsSection') resultsSection: ElementRef;

  constructor(public marcSearchService: MarcSearchService) { }

  ngOnInit(): void {
    this.marcSearchService.getSavedQueries();


  }


}
