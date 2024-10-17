import { AfterViewChecked, AfterViewInit, ChangeDetectorRef, Component, ElementRef, Input, ViewChild } from '@angular/core';
import { MarcSearchService } from '../../../services/marc-search.service';
import { MarcResultComponent } from '../marc-result/marc-result.component';
import { MARCField } from '../../../models/marc-query.model';
import { MARCTranslateService } from '../../../services/marc-translate.service';
import { AggregationBucket, AggregationResult } from '../../../models/marc-aggregation-result.model';

@Component({
  selector: 'app-marc-results',
  templateUrl: './marc-results.component.html',
  styleUrl: './marc-results.component.scss'
})
export class MarcResultsComponent implements AfterViewChecked {
  @ViewChild('marcResultComponent', { static: false }) marcResultComponent: MarcResultComponent;

  itemsPerPageList = [
    '50',
    '500',
    '1 000',
    '2 500',
    '5 000',
    '10 000'
  ];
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
    this.marcResultComponent.openModal(index + this.marcSearchService.searchFrom());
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

  changeItemsPerPageClicked(value: string) {
    const count = Number(value.replace(/\s+/g, ''));
    this.marcSearchService.itemsPerPage = count;
    this.marcSearchService.search(false).subscribe(() => { });
  }
  generateRows(bucket: AggregationBucket, parentKeys: string[] = []): any[] {
    const rows: any[] = [];

    if (!bucket || !bucket.key) {
      return rows;
    }

    const currentKeys = [...parentKeys, bucket.key];

    if (bucket.subBuckets && bucket.subBuckets.length > 0) {
      bucket.subBuckets.forEach(subBucket => {
        rows.push(...this.generateRows(subBucket, currentKeys));
      });
    } else {
      rows.push({ keys: currentKeys, docCount: bucket.docCount });
    }
    return rows;
  }



  isLastBucket(bucket: AggregationBucket): boolean {
    return !bucket.subBuckets || bucket.subBuckets.length === 0;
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
    this.marcSearchService.search(false).subscribe(() => { });
  }

  checkTextOverflow(element: HTMLElement): boolean {
    return element.scrollWidth > element.clientWidth;
  }

  prevAggResultClicked() {
    if (this.marcSearchService.currentAggResultIndex > 0) {
      let newIndex = this.marcSearchService.currentAggResultIndex - 1;
      this.onAggRowClick(this.marcSearchService.aggResults[newIndex].key, newIndex);
    }
  }

  nextAggResultClicked() {
    if (this.marcSearchService.currentAggResultIndex < (this.marcSearchService.aggResults.length - 1)) {
      let newIndex = this.marcSearchService.currentAggResultIndex + 1;
      this.onAggRowClick(this.marcSearchService.aggResults[newIndex].key, newIndex);
    }
  }

  onAggRowClick(aggKey: string, index: number) {
    this.marcSearchService.searchInAgg(aggKey, index).subscribe(() => {

    });
  }

  backToAggClicked() {
    this.marcSearchService.backToAggClicked();
  }

  onSortAggClick(sortField: string) {
    if (this.marcSearchService.sortAggField === sortField) {
      this.marcSearchService.sortAggOrder = this.marcSearchService.sortAggOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.marcSearchService.sortAggField = sortField;
      this.marcSearchService.sortAggOrder = 'asc';
    }
    this.marcSearchService.search(false).subscribe(() => { });
  }


  onPageChangedClicked(index: number) {
    this.marcSearchService.onPageChanged(index).subscribe(() => { });
  }

  downloadTableAsCSV() {
    const rows = [];

    const headers = Array.from(document.querySelectorAll('.results-table thead th .text'))
      .map(th => `"${(th as HTMLElement).textContent?.trim() || ''}"`);
    rows.push(headers.join(','));

    const dataRows = Array.from(document.querySelectorAll('.results-table tbody tr'));
    dataRows.forEach(row => {
      const rowData = Array.from(row.querySelectorAll('td')).map(td => {
        const link = td.querySelector('a');
        const value = link ? link.getAttribute('href') : (td as HTMLElement).textContent?.trim() || '';
        return `"${value?.replace(/"/g, '""')}"`;
      });
      rows.push(rowData.join(','));
    });


    const csvContent = rows.join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'table-data.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
  }

}
