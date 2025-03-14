import { AfterViewChecked, AfterViewInit, ChangeDetectorRef, Component, ElementRef, Input, OnChanges, OnInit, ViewChild } from '@angular/core';
import { MarcSearchService } from '../../../services/marc-search.service';
import { MarcResultComponent } from '../marc-result/marc-result.component';
import { MARCTranslateService } from '../../../services/marc-translate.service';
import { AggregationTableData } from '../../../models/marc-aggregation-result.model';
import { ApiService } from '../../../services/api.service';
import { determineFieldType } from '../../../utils/marc-utils';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-marc-results',
  templateUrl: './marc-results.component.html',
  styleUrl: './marc-results.component.scss'
})
export class MarcResultsComponent implements AfterViewChecked, OnInit {
  @ViewChild('marcResultComponent', { static: false }) marcResultComponent: MarcResultComponent;

  columnCutStates: { [key: string]: boolean } = {};

  itemsPerPageList = [
    '10',
    '50',
    '100',
    '200',
    '500',
    '1000',
    '20000'
  ];
  modalOpen = false;

  hoveredHeaderIndex: number = -1;

  columnRegexes: { [key: string]: string } = {};
  editingField: string | null = null;
  writingRegex: string;

  snackbarVisible = false;
  snackbarMessage = '';
  snackbarStatus: 'info' | 'success' | 'error' = 'info';

  constructor(
    public marcSearchService: MarcSearchService,
    public marcTranslateService: MARCTranslateService,
    private cdRef: ChangeDetectorRef,
    private api: ApiService,
    private sanitizer: DomSanitizer

  ) { }

  ngAfterViewChecked(): void {
    this.cdRef.detectChanges();
  }

  ngOnInit(): void {
    this.prepareFilteredResults();
    this.marcSearchService.showResults$.subscribe((show) => {
      if (show) {
        this.prepareFilteredResults();
      }
    })
  }

  moveFieldLeft(index: number): void {
    if (index > 0) {
      const fields = this.marcSearchService.searchedQuery.tableFields;

      [fields[index - 1], fields[index]] = [fields[index], fields[index - 1]];

      this.marcSearchService.searchedQuery.tableFields = [...fields];
    }
  }

  moveFieldRight(index: number): void {
    const fields = this.marcSearchService.searchedQuery.tableFields;

    if (index < fields.length - 1) {
      [fields[index], fields[index + 1]] = [fields[index + 1], fields[index]];

      this.marcSearchService.searchedQuery.tableFields = [...fields];
    }
  }


  openMarcModal(index: number, event: any) {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A') {
      return;
    }
    this.marcResultComponent.openModal(index + this.marcSearchService.searchFrom());
    this.modalOpen = true;
  }

  closeMarcModal() {
    this.modalOpen = false;
  }

  getFormattedFieldValue(field: string, result: any): string {
    if (field.endsWith('.ind_1') || field.endsWith('.ind_2')) {
      return result[field] ? result[field].replace(/^_/, '') : '';
    }
    return result[field] || '';
  }

  getFieldValues(result: any, fieldFullCode: string): string[] {
    const fieldType = this.marcTranslateService.parseFieldType(fieldFullCode);
    const { fieldCode, subfieldCode } = this.marcTranslateService.parseFullCode(fieldFullCode);
    const fieldData = result._source?.[fieldType + '_' + fieldCode];

    if (Array.isArray(fieldData) && subfieldCode) {
      return fieldData.map((item: any) => item?.[subfieldCode] || 'N/A');
    }

    if (fieldData) {
      if (fieldType == 'cf') {

        if (subfieldCode) {
          let indexes = subfieldCode.split('-');
          let indexFrom = Number(indexes[0]);
          let indexTo = Number(indexes[1]);

          if (!isNaN(indexFrom) && !isNaN(indexTo) && indexFrom <= indexTo) {
            return [fieldData.slice(indexFrom, indexTo + 1)];
          }

          if (!isNaN(indexFrom)) {
            return [fieldData.slice(indexFrom)];
          }
          return [fieldData];

        }
        return [fieldData]
      }
      if (subfieldCode) {
        return [fieldData?.[subfieldCode]]
      }
      return [fieldData];

    }
    return ['N/A'];
  }

  onTableFieldChange(value: any) {
    const fieldCode = value.item.code;
    const fieldType = determineFieldType(fieldCode);

    if (fieldType === 'df') {
      this.onTableDataFieldChange(value);
    }
    else {
      this.onTableControlFieldChange(value);
    }
  }
  onTableDataFieldChange(value: any) {
    const fieldCode = value.item.code;
    const subfieldCode = value.subfield.code;
    const dataType = 'df_';
    const fullCode = dataType + fieldCode + '.' + subfieldCode;
    if (!this.marcSearchService.searchedQuery.tableFields.includes(fullCode)) {
      this.marcSearchService.searchedQuery.tableFields.push(fullCode);
      this.marcSearchService.searchedQuery.tableFields = this.marcSearchService.sortTableFields(this.marcSearchService.searchedQuery.tableFields);
    }
    this.prepareFilteredResults();
  }

  onTableControlFieldChange(value: any) {

    const fieldCode = value.item.code;
    const dataType = 'cf_';

    let fullCode = dataType + fieldCode;
    if (value.subfield && value.subfield.code && value.subfield.code !== '') {
      let indexes = value.subfield.code.split('-');
      let indexFrom = Number(indexes[0]);
      let indexTo = Number(indexes[1]);

      if (!isNaN(indexFrom) && !isNaN(indexTo) && indexFrom <= indexTo) {
        fullCode = dataType + fieldCode + '.' + indexFrom.toString() + '-' + indexTo.toString();
      }

      else if (!isNaN(indexFrom)) {
        fullCode = dataType + fieldCode + '.' + indexFrom.toString();
      }
    }

    if (!this.marcSearchService.searchedQuery.tableFields.includes(fullCode)) {
      this.marcSearchService.searchedQuery.tableFields.push(fullCode);
      this.marcSearchService.searchedQuery.tableFields = this.marcSearchService.sortTableFields(this.marcSearchService.searchedQuery.tableFields);
    }
    this.prepareFilteredResults();

  }

  removeTableField(field: string) {
    this.marcSearchService.searchedQuery.tableFields = this.marcSearchService.searchedQuery.tableFields.filter(
      tableField => tableField !== field
    );
  }

  onPageChange(newIndex: number) {
    this.marcSearchService.setCurrentIndex(newIndex);
  }

  changeItemsPerPageClicked(value: string) {
    const count = Number(value.replace(/\s+/g, ''));
    this.marcSearchService.itemsPerPage = count;
    if (this.marcSearchService.showBackToAggResults) {
      this.marcSearchService.searchInAgg(this.marcSearchService.currentAggResultRow, this.marcSearchService.currentAggResultIndex).subscribe();
    }
    this.marcSearchService.search(false).subscribe(() => {
      ;

    });
  }


  onSortClick(sortField: string) {
    const fieldType = this.marcTranslateService.parseFieldType(sortField);
    if (fieldType === 'cf' && (this.marcTranslateService.parseFullCode(sortField).subfieldCode)) {
      return;
    }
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

  onAggSortClick(aggField: string) {
    if (this.marcSearchService.sortAggField === aggField) {
      if (this.marcSearchService.sortAggOrder === 'asc') {
        this.marcSearchService.sortAggOrder = 'desc';
      } else {
        this.marcSearchService.sortAggOrder = 'asc';
      }
    } else {
      this.marcSearchService.sortAggField = aggField;
      this.marcSearchService.sortAggOrder = 'asc';
    }
    this.marcSearchService.sortAggTable();
  }

  checkTextOverflow(element: HTMLElement): boolean {
    if (!element) return false;
    return element.scrollWidth > element.clientWidth;
  }


  prevAggResultClicked() {
    if (this.marcSearchService.currentAggResultIndex > 0) {
      let newIndex = this.marcSearchService.currentAggResultIndex - 1;
      this.onAggRowClick(this.marcSearchService.aggResults[newIndex], newIndex);
    }
  }

  nextAggResultClicked() {
    if (this.marcSearchService.currentAggResultIndex < (this.marcSearchService.aggResults.length - 1)) {
      let newIndex = this.marcSearchService.currentAggResultIndex + 1;
      this.onAggRowClick(this.marcSearchService.aggResults[newIndex], newIndex);
    }
  }

  onAggRowClick(row: AggregationTableData, index: number) {
    this.marcSearchService.page = 1;
    this.marcSearchService.searchInAgg(row, index).subscribe(() => {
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

  downloadDataAsCSV(event: any) {
    this.showSnackbar('Stahování dat...', 'info');

    this.api.search(
      this.marcSearchService.searchedQuery,
      this.marcSearchService.sortFieldFullCode,
      this.marcSearchService.sortOrder,
      false,
      event.count,
      event.offset
    ).subscribe({
      next: (response) => {
        this.showSnackbar('Zpracovávám data...', 'info');
        const hits = response.hits.hits;
        const tableFields = this.marcSearchService.searchedQuery.tableFields;

        const csvData = hits.map((hit: any) => {
          return tableFields.map((field: string) => {
            if (field.includes('.')) {
              const [objectKey, valueKey] = field.split('.');
              const list = hit._source[objectKey];

              if (Array.isArray(list)) {
                const values = list
                  .map((item: any) => (item[valueKey] ? item[valueKey] : ''))
                  .filter((val: string) => val);
                return `"${values.join(' | ')}"`;
              }

              return '""';
            } else {
              const value = hit._source[field];
              return `"${value ? value.toString().replace(/"/g, '""') : ''}"`;
            }
          });
        });

        const csvHeader = tableFields.map(field => `"${field}"`).join(',');

        const csvContent = [
          csvHeader,
          ...csvData.map((row: string[]) => row.join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'data.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        this.showSnackbar('Dokončeno!', 'success');
      },
      error: (error) => {
        console.log(error);

        this.showSnackbar('Chyba při stahování dat. ' + error.error.error.reason, 'error');
      }
    });

  }


  sanitizeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }


  downloadTableAsCSV() {
    const rows: string[] = [];

    const headers = this.marcSearchService.searchedQuery.tableFields.map(field => `"${field}"`);
    rows.push(headers.join(','));

    this.marcSearchService.filteredResults.forEach(result => {
      const rowData = this.marcSearchService.searchedQuery.tableFields.map(field => {
        let value = result[field] || '';

        if (field === 'df_856.u' && typeof value === 'string') {
          const links = value.split('|').map(link => `"${link}"`).join(' | ');
          return links;
        }

        return `"${String(value).replace(/"/g, '""')}"`;
      });

      rows.push(rowData.join(','));
    });

    const csvContent = rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'table-data.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }


  showSnackbar(message: string, status: 'info' | 'success' | 'error') {
    this.snackbarMessage = message;
    this.snackbarStatus = status;
    this.snackbarVisible = true;

    if (this.snackbarStatus === 'success') {
      setTimeout(() => this.snackbarVisible = false, 2000);

    }
  }


  onHeaderHover(index: number): void {
    this.hoveredHeaderIndex = index;
  }

  onHeaderLeave(): void {
    this.hoveredHeaderIndex = -1;
  }

  splitValues(index: number, fullCode: string): void {
    this.marcSearchService.splitByFullCode = fullCode;
    this.prepareFilteredResults();
  }


  mergeValues() {
    this.marcSearchService.splitByFullCode = '';
    this.prepareFilteredResults();

  }

  toggleShowFullUrl(show: boolean): void {
    this.marcSearchService.showFullUrl = show;
  }

  private parseRegex(input: string): RegExp {
    if (!input) {
      return /.*/;
    }

    if (input.startsWith('*') && input.endsWith('*')) {
      return new RegExp(input.slice(1, -1), 'i'); // `i` pro case-insensitive
    } else if (input.startsWith('*')) {
      return new RegExp(`${input.slice(1)}$`, 'i');
    } else if (input.endsWith('*')) {
      return new RegExp(`^${input.slice(0, -1)}`, 'i');
    } else {
      return new RegExp(`^${input}$`, 'i');
    }
  }


  prepareFilteredResults(): void {
    this.marcSearchService.filteredResults = [];

    const splitField = this.marcSearchService.splitByFullCode?.split('.')[0];
    const splitSubfield = this.marcSearchService.splitByFullCode?.split('.')[1];

    this.marcSearchService.results.forEach((result, originalIndex) => {
      let filteredFields: { [key: string]: any[] } = {};

      // 1. Filtrace podle regexů
      this.marcSearchService.searchedQuery.tableFields.forEach(tableField => {
        const [field, subfield] = tableField.split('.');
        const regexString = this.columnRegexes[tableField];
        let fieldValues = result._source?.[field];

        if (!Array.isArray(fieldValues)) {
          fieldValues = fieldValues ? [fieldValues] : [];
        }

        if (!filteredFields[field]) {
          filteredFields[field] = fieldValues;
        }

        if (regexString) {
          const regex = this.parseRegex(regexString);
          filteredFields[field] = filteredFields[field].filter((item: any) => {
            const valueToFilter = subfield ? item?.[subfield] || '' : item || '';
            return regex.test(valueToFilter);
          });
        }
      });

      // 2. Splitování hodnot
      if (splitField) {
        const splitValues = filteredFields[splitField] || [];
        if (splitValues.length > 0) {
          splitValues.forEach((splitItem: any) => {
            const splitRow: any = { index: originalIndex };

            this.marcSearchService.searchedQuery.tableFields.forEach(field => {
              const [fieldMain, fieldSub] = field.split('.');
              if (fieldMain === splitField) {
                splitRow[field] = fieldSub ? splitItem?.[fieldSub] || '' : splitItem || '';
              } else {
                const values = filteredFields[fieldMain] || [];
                splitRow[field] = values.map((item: any) => fieldSub ? item?.[fieldSub] || '' : item || '').join(' | ');
              }
            });

            this.marcSearchService.filteredResults.push(splitRow);
          });
        } else {
          const emptyRow: any = { index: originalIndex };
          this.marcSearchService.searchedQuery.tableFields.forEach(tableField => {
            const [field, subfield] = tableField.split('.');
            if (field === splitField) {
              emptyRow[tableField] = '';
            } else {
              let values = filteredFields[field] || [];

              emptyRow[tableField] = values.map((item: any) => subfield ? item?.[subfield] || '' : item || '').join(' | ');
            }
          });

          this.marcSearchService.filteredResults.push(emptyRow);
        }
      } else {
        // Bez splitování
        const newRow: any = { index: originalIndex };
        this.marcSearchService.searchedQuery.tableFields.forEach(field => {
          const [fieldMain, fieldSub] = field.split('.');
          const values = filteredFields[fieldMain] || [];
          newRow[field] = values.map((item: any) => fieldSub ? item?.[fieldSub] || '' : item || '').join(' | ');
        });

        if (Object.values(newRow).some(value => value !== '')) {
          this.marcSearchService.filteredResults.push(newRow);
        }
      }
    });
    console.log('Filtered results: ', this.marcSearchService.filteredResults);

  }

  formatLink(link: string): string {
    return link.replace(/\//g, '/\u200B');
  }


  toggleEditField(field: string): void {
    this.editingField = field;
    this.writingRegex = this.columnRegexes[field] || '';
  }

  confirmRegexChange(field: string): void {
    this.columnRegexes[field] = this.writingRegex;
    this.editingField = null;
    this.prepareFilteredResults();
    console.log(`Regex pro ${field} byl potvrzen: ${this.writingRegex}`);
  }

  cancelRegexChange(): void {
    this.writingRegex = '';
    this.editingField = null;
    this.prepareFilteredResults();

  }

  getDisplayedRowCount(): number {
    if (!this.marcSearchService.results.length) {
      return 0;
    }

    if (!this.marcSearchService.splitByFullCode) {
      return this.marcSearchService.results.length;
    }

    const splitField = this.marcSearchService.splitByFullCode.split('.')[0];
    let rowCount = 0;

    this.marcSearchService.results.forEach(result => {
      const fieldValues = result._source[splitField] || [];
      rowCount += Array.isArray(fieldValues) && fieldValues.length > 0 ? fieldValues.length : 1;
    });

    return rowCount;
  }

}
