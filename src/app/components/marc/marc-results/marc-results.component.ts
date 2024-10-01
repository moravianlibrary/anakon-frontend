import { AfterViewChecked, AfterViewInit, ChangeDetectorRef, Component, ElementRef, Input, ViewChild } from '@angular/core';
import { MarcSearchService } from '../../../services/marc-search.service';
import { MarcResultComponent } from '../marc-result/marc-result.component';
import { MARCField } from '../../../models/marc-query.model';
import { MARCTranslateService } from '../../../services/marc-translate.service';

@Component({
  selector: 'app-marc-results',
  templateUrl: './marc-results.component.html',
  styleUrl: './marc-results.component.scss'
})
export class MarcResultsComponent implements AfterViewChecked {
  @ViewChild('marcResultComponent', { static: false }) marcResultComponent: MarcResultComponent;

  modalOpen = false;

  constructor(
    public marcSearchService: MarcSearchService,
    public marcTranslateService: MARCTranslateService,
    private cdRef: ChangeDetectorRef
  ) { }

  ngAfterViewChecked(): void {
    this.cdRef.detectChanges();
  }
  openMarcModal(index: number) {
    this.marcResultComponent.openModal(index);
    this.modalOpen = true;
  }

  closeMarcModal() {
    this.modalOpen = false;
  }

  getFieldValues(result: any, field: MARCField): string[] {
    const fieldData = result._source?.[field.type + '_' + field.fieldCode];

    if (Array.isArray(fieldData)) {
      return fieldData.map((item: any) => item?.[field.subfieldCode] || 'Nenalezeno');
    }

    return [fieldData?.[field.subfieldCode] || 'Nenalezeno'];
  }

  onPageChange(newIndex: number) {
    this.marcSearchService.setCurrentIndex(newIndex);
  }

  onSortClick(sortField: string) {

    if (this.marcSearchService.sortFieldFullCode === sortField) {
      if (this.marcSearchService.sortOrder === 'asc') {
        this.marcSearchService.sortOrder = 'desc';
      } else {
        this.marcSearchService.sortOrder = 'asc';
      }
    } else {
      this.marcSearchService.sortFieldFullCode = sortField;
      this.marcSearchService.sortOrder = 'asc';
    }
    this.marcSearchService.search();
  }

  checkTextOverflow(element: HTMLElement): boolean {
    return element.scrollWidth > element.clientWidth;
  }

  onAggRowClick(aggKey: string) {
    this.marcSearchService.searchInAgg(aggKey);
  }

  backToAggClicked() {
    this.marcSearchService.search();
  }

  onSortAggClick(sortField: string) {
    if (this.marcSearchService.sortAggField === sortField) {
      this.marcSearchService.sortAggOrder = this.marcSearchService.sortAggOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.marcSearchService.sortAggField = sortField;
      this.marcSearchService.sortAggOrder = 'asc';
    }
    this.marcSearchService.search();
  }

}
