import { AfterViewChecked, AfterViewInit, ChangeDetectorRef, Component, ElementRef, HostListener, Input, OnChanges, OnInit, ViewChild } from '@angular/core';
import { MarcSearchService } from '../../../services/marc-search.service';
import { MarcResultComponent } from '../marc-result/marc-result.component';
import { MARCTranslateService } from '../../../services/marc-translate.service';
import { AggregationTableData } from '../../../models/marc-aggregation-result.model';
import { ApiService } from '../../../services/api.service';
import { determineFieldType, extractFieldCode } from '../../../utils/marc-utils';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MARCProcessedData } from '../../../models/marc-search.model';
import { DropdownService } from '../../../services/dropdown.service';

@Component({
  selector: 'app-marc-results',
  templateUrl: './marc-results.component.html',
  styleUrl: './marc-results.component.scss'
})
export class MarcResultsComponent implements AfterViewChecked, OnInit {
  @ViewChild('marcResultComponent', { static: false }) marcResultComponent: MarcResultComponent;
  @ViewChild('dialogInput') inputElement!: ElementRef;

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

  showSaveQueryDialog = false;
  queryName: string = '';
  isQuerySaved = false;

  displayAggData = (aggResult: AggregationTableData) => aggResult.keyValuePairs.toString();

  constructor(
    public marcSearchService: MarcSearchService,
    public marcTranslateService: MARCTranslateService,
    private cdRef: ChangeDetectorRef,
    private api: ApiService,
    private sanitizer: DomSanitizer,
    public dropdownService: DropdownService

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

  onOpenSaveQueryDialog() {
    this.showSaveQueryDialog = true;

    setTimeout(() => {
      this.inputElement.nativeElement.focus();
    }, 0);
  }

  closeQueryDialog() {
    this.queryName = '';
    this.showSaveQueryDialog = false;
  }

  onMoveFieldLeft(index: number): void {
    if (index > 0) {
      const fields = this.marcSearchService.searchedQuery.tableFields;

      [fields[index - 1], fields[index]] = [fields[index], fields[index - 1]];

      this.marcSearchService.searchedQuery.tableFields = [...fields];
    }
  }

  onMoveFieldRight(index: number): void {
    const fields = this.marcSearchService.searchedQuery.tableFields;

    if (index < fields.length - 1) {
      [fields[index], fields[index + 1]] = [fields[index + 1], fields[index]];

      this.marcSearchService.searchedQuery.tableFields = [...fields];
    }
  }


  onOpenMarcModal(index: number, event: any) {
    const target = event.target as HTMLElement;
    if (target.tagName === 'A') {
      return;
    }
    this.marcResultComponent.openModal(index + this.marcSearchService.searchFrom());
    this.modalOpen = true;
  }

  onCloseMarcModal() {
    this.modalOpen = false;
  }

  getFormattedFieldValue(field: string, result: any): string {
    if (field.endsWith('.ind_1') || field.endsWith('.ind_2')) {
      return result[field] ? result[field].replace(/_/g, '') : '';
    }
    return result[field] || '';
  }

  getFieldValues(result: any, fieldFullCode: string): string[] {
    const fieldType = determineFieldType(extractFieldCode(fieldFullCode));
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

  onChangeTableField(value: any) {
    const fieldCode = value.item.code;
    const fieldType = determineFieldType(fieldCode);

    this.changeableDataField(value);
  }

  changeableDataField(value: any) {
    const fieldCode = value.item.code;
    let subfieldCode = value.subfield.code;
    const dataType = determineFieldType(fieldCode) + '_';
    if (subfieldCode !== '') {
      subfieldCode = '.' + subfieldCode;
    }
    const fullCode = dataType + fieldCode + subfieldCode;
    if (!this.marcSearchService.searchedQuery.tableFields.includes(fullCode)) {
      this.marcSearchService.searchedQuery.tableFields.push(fullCode);
      this.marcSearchService.searchedQuery.tableFields = this.marcSearchService.sortTableFields(this.marcSearchService.searchedQuery.tableFields);
    }
    this.prepareFilteredResults();
  }

  onRemoveTableField(field: string) {
    this.marcSearchService.searchedQuery.tableFields = this.marcSearchService.searchedQuery.tableFields.filter(
      tableField => tableField !== field
    );
  }

  onPageChange(newIndex: number) {
    this.marcSearchService.setCurrentIndex(newIndex);
  }

  onChangeItemsPerPage(value: string) {
    const count = Number(value.replace(/\s+/g, ''));
    this.marcSearchService.itemsPerPage = count;
    if (this.marcSearchService.showBackToAggResults) {
      this.marcSearchService.searchInAgg(this.marcSearchService.currentAggResultRow, this.marcSearchService.currentAggResultIndex).subscribe();
    }
    else {
      this.marcSearchService.search(false).subscribe(() => { });
    }
  }


  onSort(sortField: string) {
    const fieldType = determineFieldType(extractFieldCode(sortField));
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

  onSortAgg(aggField: string) {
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


  onClickPrevAggResult() {
    if (this.marcSearchService.currentAggResultIndex > 0) {
      let newIndex = this.marcSearchService.currentAggResultIndex - 1;
      this.onClickAggRow(this.marcSearchService.aggResults[newIndex], newIndex);
    }
  }

  onClickNextAggResult() {
    if (this.marcSearchService.currentAggResultIndex < (this.marcSearchService.aggResults.length - 1)) {
      let newIndex = this.marcSearchService.currentAggResultIndex + 1;
      this.onClickAggRow(this.marcSearchService.aggResults[newIndex], newIndex);
    }
  }

  onChangeAggResult(aggResult: AggregationTableData) {
    const newIndex = this.marcSearchService.aggResults.findIndex(result => result.keyValuePairs === aggResult.keyValuePairs);
    this.onClickAggRow(aggResult, newIndex);
  }

  onClickAggRow(row: AggregationTableData, index: number) {
    this.marcSearchService.page = 1;
    this.marcSearchService.searchInAgg(row, index).subscribe(() => {
    });
  }

  onBackToAgg() {
    this.marcSearchService.backToAgg();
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


  onPageChanged(index: number) {
    this.marcSearchService.onPageChanged(index).subscribe(() => { });
  }


  sanitizeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }


  onDownloadTableAsCSV() {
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


  onHoverHeader(index: number): void {
    this.hoveredHeaderIndex = index;
  }

  onLeaveHeader(): void {
    this.hoveredHeaderIndex = -1;
  }

  onSplitValues(index: number, fullCode: string): void {
    this.marcSearchService.splitByFullCode = fullCode;
    this.prepareFilteredResults();
  }

  onMergeValues() {
    this.marcSearchService.splitByFullCode = '';
    this.prepareFilteredResults();
  }

  onToggleShowFullUrl(show: boolean): void {
    this.marcSearchService.showFullUrl = show;
  }

  private parseRegex(input: string): RegExp | { test: (value: string) => boolean } {
    if (!input) {
      return /.*/;
    }

    const isNegated = input.startsWith('!');
    const rawInput = isNegated ? input.slice(1) : input;

    const escaped = rawInput.replace(/[-[\]/{}()+?.\\^$|]/g, '\\$&');
    const pattern = escaped.replace(/\*/g, '.*');

    const regex = new RegExp(`^${pattern}$`, 'i');

    if (isNegated) {
      return {
        test: (value: string) => !regex.test(value)
      };
    }

    return regex;
  }

  prepareFilteredResults(): void {
    this.marcSearchService.filteredResults = [];

    const splitField = this.marcSearchService.splitByFullCode?.split('.')[0];
    const splitSubfield = this.marcSearchService.splitByFullCode?.split('.')[1];

    const updatedTableFields = this.marcSearchService.searchedQuery.tableFields.map(field => {
      const [fieldCode, subfield] = field.split('.');
      if (determineFieldType(extractFieldCode(fieldCode)) === 'cf') {
        if (!subfield) {
          return `${field}.fullValue`;
        } else {
          return field;
        }
      } else {
        return field;
      }
    });

    this.marcSearchService.results.forEach((result, originalIndex) => {
      let regexedValues: MARCProcessedData = {};


      updatedTableFields.forEach(tableFieldFullCode => {

        // 1. Zpracování dat
        const [tableField, tableSubfield] = tableFieldFullCode.split('.');
        const tableFieldType = determineFieldType(extractFieldCode(tableField));

        let fieldValues = result._source?.[tableField];

        if (!Array.isArray(fieldValues)) {
          fieldValues = fieldValues ? [fieldValues] : [];
        }

        if (tableFieldType === 'cf') {
          if (!regexedValues[tableField]) {
            regexedValues[tableField] = [{}];
          }

          fieldValues.forEach((item: any) => {
            const subfieldValue = this.getControlFieldValue(tableFieldFullCode, item);

            Object.entries(subfieldValue).forEach(([subfield, value]) => {
              regexedValues[tableField][0][subfield] = value;
            });
          });


        } else {
          if (!regexedValues[tableField]) {
            regexedValues[tableField] = [];
          }

          fieldValues.forEach((item: any, index: number) => {
            if (!regexedValues[tableField][index]) {
              regexedValues[tableField][index] = {};
            }

            if (tableSubfield && item[tableSubfield] !== undefined) {
              regexedValues[tableField][index][tableSubfield] = item[tableSubfield];
            }
          });
        }

        // 2. Filtrace podle regexů
        const regexString = this.columnRegexes[tableFieldFullCode];

        if (regexString) {
          const regex = this.parseRegex(regexString);

          regexedValues[tableField].forEach((item: any) => {
            if (item[tableSubfield] !== undefined) {
              let valueToFilter = item[tableSubfield];
              if (!regex.test(valueToFilter)) {
                item[tableSubfield] = '';
              }
            }
          });
        }

      });

      // 3. Splitování hodnot
      if (splitField) {
        const splitValues = regexedValues[splitField] || [];
        if (splitValues.length > 0) {
          splitValues.forEach((splitItem: any) => {
            const splitRow: any = { index: originalIndex };

            updatedTableFields.forEach(tableFieldFullCode => {
              const [tableField, tableSubfield] = tableFieldFullCode.split('.');
              const modifiedTableFieldFullCode = tableFieldFullCode.replace('.fullValue', '');

              if (tableField === splitField) {
                splitRow[modifiedTableFieldFullCode] = splitItem[tableSubfield] || '';
              } else {
                const values = regexedValues[tableField] || [];
                splitRow[modifiedTableFieldFullCode] = values.map((item: any) => item[tableSubfield] || '').join(' | ');
              }
            });

            this.marcSearchService.filteredResults.push(splitRow);
          });
        } else {
          const emptyRow: any = { index: originalIndex };
          updatedTableFields.forEach(tableFieldFullCode => {
            const modifiedTableFieldFullCode = tableFieldFullCode.replace('.fullValue', '');
            const [tableField, tableSubfield] = tableFieldFullCode.split('.');
            if (tableField === splitField) {
              emptyRow[modifiedTableFieldFullCode] = '';
            } else {
              let values = regexedValues[tableField] || [];

              emptyRow[modifiedTableFieldFullCode] = values.map((item: any) => item[tableSubfield] || '').join(' | ');
            }
          });

          this.marcSearchService.filteredResults.push(emptyRow);
        }
      } else {
        // Bez splitování
        const newRow: any = { index: originalIndex };
        updatedTableFields.forEach(tableFieldFullCode => {
          const [fieldMain, fieldSub] = tableFieldFullCode.split('.');
          const values = regexedValues[fieldMain] || [];

          const modifiedTableFieldFullCode = tableFieldFullCode.replace('.fullValue', '');
          newRow[modifiedTableFieldFullCode] = values.map((item: any) => item[fieldSub] || '').join(' | ');

        });

        if (Object.values(newRow).some(value => value !== '')) {
          this.marcSearchService.filteredResults.push(newRow);
        }
      }
    });
    console.log(this.marcSearchService.filteredResults);

  }

  private getControlFieldValue(fullFieldCode: string, value: string): { [subfieldCode: string]: string } {
    const [field, subfield] = fullFieldCode.split('.');

    if (!subfield || subfield === 'fullValue') {
      return { 'fullValue': value };
    }

    let [indexFrom, indexTo] = subfield.split('-').map(Number);
    if (!isNaN(indexFrom)) {
      return !isNaN(indexTo)
        ? { [subfield]: value.substring(indexFrom, indexTo + 1) }
        : { [subfield]: value.substring(indexFrom) };
    }

    return { 'fullValue': value };
  }



  formatLink(link: string): string {
    return link.replace(/\//g, '/\u200B');
  }


  onToggleEditField(field: string): void {
    this.editingField = field;
    this.writingRegex = this.columnRegexes[field] || '';
  }

  confirmRegexChange(field: string): void {
    this.columnRegexes[field] = this.writingRegex;
    this.editingField = null;
    this.prepareFilteredResults();
  }

  cancelRegexChange(): void {
    this.writingRegex = '';
    this.editingField = null;
    this.prepareFilteredResults();

  }

  onBackToSearch() {
    this.marcSearchService.visibleView = 'search';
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

  saveQuery() {
    let queryName = this.queryName.trim();
    if (queryName === '') {
      alert('Prosím, zadejte název dotazu.');
      return;
    }
    // let deepCopyQuery = this.marcSearchService.deepCopyQuery(this.marcSearchService.searchedQuery);

    // deepCopyQuery.aggregations = deepCopyQuery.aggregations.filter(aggregation => aggregation.fullCode && aggregation.fullCode.trim() !== '' && aggregation.subfieldUserSelected === true);
    // const queryCopy = {
    //   name: this.queryName,
    //   query: {
    //     ...deepCopyQuery
    //   }
    // };

    // this.api.saveQuery(queryName, JSON.stringify(queryCopy)).subscribe({
    //   next: (response: any) => {
    //     if (response && response.id) {
    //       this.isQuerySaved = true;
    //       this.marcSearchService.getSavedQueries().subscribe();
    //       setTimeout(() => {
    //         this.isQuerySaved = false;
    //         this.showSaveQueryDialog = false;
    //       }, 2000);
    //     } else {
    //       console.error("Nesprávná odpověď od serveru", response);
    //       alert("Nastala chyba při ukládání dotazu.");
    //     }
    //   },
    //   error: (err) => {
    //     if (err.status === 400) {
    //       console.error("Nesprávná vstupní data:", err);
    //       alert("Nastala chyba: Nesprávná vstupní data.");
    //     } else if (err.status === 403) {
    //       console.error("Neplatné nebo chybějící pověření:", err);
    //       alert("Nemáš oprávnění k této operaci.");
    //     } else if (err.status === 500) {
    //       console.error("Interní chyba serveru:", err);
    //       alert("Došlo k chybě na serveru. Zkus to prosím znovu později.");
    //     } else {
    //       console.error("Neočekávaná chyba:", err);
    //       alert("Nastala neočekávaná chyba.");
    //     }
    //   }
    // });
  }





  @HostListener('click', ['$event']) handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeQueryDialog();
    }
  }

  @HostListener('document:keydown.enter', ['$event']) onEnterKey(event: KeyboardEvent) {
    this.dropdownService.isAnyDropdownOpen()
    if (this.showSaveQueryDialog) {
      this.saveQuery()
    }
  }

}
