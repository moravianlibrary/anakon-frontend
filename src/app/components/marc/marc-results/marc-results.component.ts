import { Component, Input, ViewChild } from '@angular/core';
import { MarcSearchService } from '../../../services/marc-search.service';
import { MarcResultComponent } from '../marc-result/marc-result.component';

@Component({
  selector: 'app-marc-results',
  templateUrl: './marc-results.component.html',
  styleUrl: './marc-results.component.scss'
})
export class MarcResultsComponent {
  @ViewChild('marcResultComponent', { static: false }) marcResultComponent: MarcResultComponent;

  modalOpen = false;

  constructor(
    public marcSearchService: MarcSearchService
  ) { }

  openMarcModal(index: number) {
    this.marcResultComponent.openModal(index);
    this.modalOpen = true;
  }

  closeMarcModal() {
    this.modalOpen = false;
  }

  toggleDetails(result: any) {
    result.showDetails = !result.showDetails;
  }

  getFieldValues(result: any, fullFieldCode: string): string[] {
    const [fieldCode, subfieldCode] = fullFieldCode.split('$');
    const fieldData = result._source?.['df_' + fieldCode];

    if (Array.isArray(fieldData)) {
      return fieldData.map((item: any) => item?.[subfieldCode] || 'Nenalezeno');
    }

    return [fieldData?.[subfieldCode] || 'Nenalezeno'];
  }

  onPageChange(newIndex: number) {
    this.marcSearchService.setCurrentIndex(newIndex);
  }

  onSortClick(sortField: string) {
    let formatedSortField: string = this.marcSearchService.formatFieldToElastic(sortField, 'df');

    if (this.marcSearchService.sortField === formatedSortField) {
      if (this.marcSearchService.sortOrder === 'asc') {
        this.marcSearchService.sortOrder = 'desc';
      } else {
        this.marcSearchService.sortOrder = 'asc';
      }
    } else {
      this.marcSearchService.sortField = formatedSortField;
      this.marcSearchService.sortOrder = 'asc';
    }
    this.marcSearchService.search();
  }

  checkTextOverflow(element: HTMLElement): boolean {
    return element.scrollWidth > element.clientWidth;
  }

}
