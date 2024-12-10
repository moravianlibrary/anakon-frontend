import { AfterViewChecked, AfterViewInit, ChangeDetectorRef, Component, ElementRef, Input, OnChanges, OnInit, ViewChild } from '@angular/core';
import { MarcSearchService } from '../../../services/marc-search.service';
import { MarcResultComponent } from '../marc-result/marc-result.component';
import { MARCField } from '../../../models/marc-query.model';
import { MARCTranslateService } from '../../../services/marc-translate.service';
import { AggregationTableData } from '../../../models/marc-aggregation-result.model';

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
    '500',
    '1 000',
    '2 500',
    '5 000',
    '10 000'
  ];
  modalOpen = false;

  hoveredHeaderIndex: number = -1;

  columnRegexes: { [key: string]: string } = {};
  editingField: string | null = null;
  writingRegex: string;

  constructor(
    public marcSearchService: MarcSearchService,
    public marcTranslateService: MARCTranslateService,
    private cdRef: ChangeDetectorRef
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
    if (value.subfield) {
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
    this.marcSearchService.search(false).subscribe(() => { });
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


  // applyRegexToField(field: string, values: string[]): string[] {
  //   const regexString = this.columnRegexes[field];
  //   if (!regexString) {
  //     return values;
  //   }

  //   const regex = this.parseRegex(regexString);

  //   const filteredValues = values.filter(value => regex.test(value));
  //   return filteredValues.length > 0 ? filteredValues : [];
  // }

  //here
  prepareFilteredResults(): void {
    this.marcSearchService.filteredResults = [];

    const splitField = this.marcSearchService.splitByFullCode?.split('.')[0];
    const splitSubfield = this.marcSearchService.splitByFullCode?.split('.')[1];

    console.log(this.marcSearchService.results);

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

    console.log('Filtered Results:', this.marcSearchService.filteredResults);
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
