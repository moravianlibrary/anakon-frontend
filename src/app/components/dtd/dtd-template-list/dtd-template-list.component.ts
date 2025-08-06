import { Component } from '@angular/core';

@Component({
  selector: 'app-dtd-template-list',
  templateUrl: './dtd-template-list.component.html',
  styleUrl: './dtd-template-list.component.scss'
})
export class DtdTemplateListComponent {

  searchInput: string = '';

  templates = [
    { code: 'TEST', name: 'Test', params: 'max_duration, failure_strategy' }
  ];
}
