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

  openHeaderIndex: number = -1;

  columnRegexes: { [key: string]: string } = {};
  editingField: string | null = null;
  writingRegex: string;

  snackbarVisible = false;
  snackbarMessage = '';
  snackbarStatus: 'info' | 'success' | 'error' = 'info';

  showSaveQueryDialog = false;
  showSavedQueryDialog = false;
  queryName: string = '';

  displayAggData = (aggResult: AggregationTableData) => aggResult.keyValuePairs.toString();

  getAggLabel = (row: AggregationTableData | null | undefined): string =>
    row ? this.marcSearchService.getAggOptionLabel(row) : '';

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

  closeAnyDialog() {
    this.queryName = '';
    this.showSaveQueryDialog = false;
    this.showSavedQueryDialog = false;
  }

  selectAll(event: any) {
    event.target.select();
  }

  queryNameFilled() {
    return this.queryName.length !== 0;
  }


  onMoveFieldLeft(index: number): void {
    if (index > 0) {
      const fields = this.marcSearchService.searchedQuery.tableFields;

      [fields[index - 1], fields[index]] = [fields[index], fields[index - 1]];

      this.marcSearchService.searchedQuery.tableFields = [...fields];

      this.openHeaderIndex = -1;
    }
  }

  onMoveFieldRight(index: number): void {
    const fields = this.marcSearchService.searchedQuery.tableFields;

    if (index < fields.length - 1) {
      [fields[index], fields[index + 1]] = [fields[index + 1], fields[index]];

      this.marcSearchService.searchedQuery.tableFields = [...fields];
      this.openHeaderIndex = -1;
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

  onAddTableField(value: any) {
    const fieldCode = value.groupCode;
    const subfieldCode = value.itemCode;
    const fieldType = determineFieldType(fieldCode);

    const fullCode = fieldType + '_' + fieldCode + (subfieldCode ? '.' + subfieldCode : '');
    this.addTableField(fullCode);
  }

  addTableField(fullCode: string) {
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
    if (this.marcSearchService.visibleView === 'agg') {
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
      this.marcSearchService.sortOrder = this.marcSearchService.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.marcSearchService.sortFieldFullCode = sortField;
      this.marcSearchService.sortOrder = 'asc';
    }

    this.marcSearchService.page = 1;

    if (this.marcSearchService.previousView === 'agg') {
      this.marcSearchService
        .searchInAgg(this.marcSearchService.currentAggResultRow, this.marcSearchService.currentAggResultIndex)
        .subscribe(() => { });
    } else {
      this.marcSearchService.search(false).subscribe(() => { });
    }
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
    const svc = this.marcSearchService;
    const newIndex = svc.currentAggResultIndex - 1;
    if (newIndex >= svc.aggOriginStart()) {
      this.onClickAggRow(svc.aggResults[newIndex], newIndex);
    }
  }

  onClickNextAggResult() {
    const svc = this.marcSearchService;
    const newIndex = svc.currentAggResultIndex + 1;
    if (newIndex <= svc.aggOriginEnd()) {
      this.onClickAggRow(svc.aggResults[newIndex], newIndex);
    }
  }

  onChangeAggResult(row: AggregationTableData) {
    const idx = this.marcSearchService.getGlobalIndexForAggRow(row);
    if (idx >= this.marcSearchService.aggOriginStart() && idx <= this.marcSearchService.aggOriginEnd()) {
      this.onClickAggRow(row, idx);
    }
  }


  onClickAggRow(row: AggregationTableData, index: number) {
    this.marcSearchService.page = 1;

    this.marcSearchService.setAggOrigin(
      this.marcSearchService.pageAgg,
      this.marcSearchService.itemsPerPageAgg
    );

    this.marcSearchService.searchInAgg(row, index).subscribe(() => { });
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

    if (this.marcSearchService.visibleView === 'agg') {
      const aggKeys = this.marcSearchService.searchedAggKeys;
      const headers = [...aggKeys, 'count'].map(h => `"${h}"`);
      rows.push(headers.join(','));

      const slice = this.marcSearchService.getAggPageSlice();
      slice.forEach(row => {
        const cols = aggKeys.map(k => {
          const val = (row.keyValuePairs?.[k] ?? 'NaN');
          return `"${String(val).replace(/"/g, '""')}"`;
        });
        cols.push(`"${String(row.count).replace(/"/g, '""')}"`);
        rows.push(cols.join(','));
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
      return;
    }

    const headers = this.marcSearchService.searchedQuery.tableFields.map(field => `"${field}"`);
    rows.push(headers.join(','));

    this.marcSearchService.filteredResults.forEach(result => {
      const rowData = this.marcSearchService.searchedQuery.tableFields.map(field => {
        let value = result[field] ?? '';

        if (field === 'df_856.u' && typeof value === 'string') {
          const links = value
            .split('|')
            .map(link => `"${String(link).replace(/"/g, '""')}"`)
            .join(' | ');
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


  // onHoverHeader(index: number): void {
  //   this.hoveredHeaderIndex = index;
  // }

  // onLeaveHeader(): void {
  //   this.hoveredHeaderIndex = -1;
  // }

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

  // prepareFilteredResults(): void {
  //   this.marcSearchService.filteredResults = [];

  //   const splitField = this.marcSearchService.splitByFullCode?.split('.')[0];
  //   const splitSubfield = this.marcSearchService.splitByFullCode?.split('.')[1];

  //   const updatedTableFields = this.marcSearchService.searchedQuery.tableFields.map(field => {
  //     const [fieldCode, subfield] = field.split('.');
  //     if (determineFieldType(extractFieldCode(fieldCode)) === 'cf') {
  //       if (!subfield) {
  //         return `${field}.fullValue`;
  //       } else {
  //         return field;
  //       }
  //     } else {
  //       return field;
  //     }
  //   });

  //   this.marcSearchService.results.forEach((result, originalIndex) => {
  //     let regexedValues: MARCProcessedData = {};


  //     updatedTableFields.forEach(tableFieldFullCode => {

  //       // 1. Zpracování dat
  //       const [tableField, tableSubfield] = tableFieldFullCode.split('.');
  //       const tableFieldType = determineFieldType(extractFieldCode(tableField));

  //       let fieldValues = result._source?.[tableField];

  //       if (!Array.isArray(fieldValues)) {
  //         fieldValues = fieldValues ? [fieldValues] : [];
  //       }

  //       if (tableFieldType === 'cf') {
  //         if (!regexedValues[tableField]) {
  //           regexedValues[tableField] = [{}];
  //         }

  //         fieldValues.forEach((item: any) => {
  //           const subfieldValue = this.getControlFieldValue(tableFieldFullCode, item);

  //           Object.entries(subfieldValue).forEach(([subfield, value]) => {
  //             regexedValues[tableField][0][subfield] = value;
  //           });
  //         });


  //       } else {
  //         if (!regexedValues[tableField]) {
  //           regexedValues[tableField] = [];
  //         }

  //         fieldValues.forEach((item: any, index: number) => {
  //           if (!regexedValues[tableField][index]) {
  //             regexedValues[tableField][index] = {};
  //           }

  //           if (tableSubfield && item[tableSubfield] !== undefined) {
  //             regexedValues[tableField][index][tableSubfield] = item[tableSubfield];
  //           }
  //         });
  //       }

  //       // 2. Filtrace podle regexů
  //       const regexString = this.columnRegexes[tableFieldFullCode];

  //       if (regexString) {
  //         const regex = this.parseRegex(regexString);

  //         regexedValues[tableField].forEach((item: any) => {
  //           if (item[tableSubfield] !== undefined) {
  //             let valueToFilter = item[tableSubfield];
  //             if (!regex.test(valueToFilter)) {
  //               item[tableSubfield] = '';
  //             }
  //           }
  //         });
  //       }

  //     });

  //     // 3. Splitování hodnot
  //     if (splitField) {
  //       const splitValues = regexedValues[splitField] || [];
  //       if (splitValues.length > 0) {
  //         splitValues.forEach((splitItem: any) => {
  //           const splitRow: any = { index: originalIndex };

  //           updatedTableFields.forEach(tableFieldFullCode => {
  //             const [tableField, tableSubfield] = tableFieldFullCode.split('.');
  //             const modifiedTableFieldFullCode = tableFieldFullCode.replace('.fullValue', '');

  //             if (tableField === splitField) {
  //               splitRow[modifiedTableFieldFullCode] = splitItem[tableSubfield] || '';
  //             } else {
  //               const values = regexedValues[tableField] || [];
  //               splitRow[modifiedTableFieldFullCode] = values.map((item: any) => item[tableSubfield] || '').join(' | ');
  //             }
  //           });

  //           this.marcSearchService.filteredResults.push(splitRow);
  //         });
  //       } else {
  //         const emptyRow: any = { index: originalIndex };
  //         updatedTableFields.forEach(tableFieldFullCode => {
  //           const modifiedTableFieldFullCode = tableFieldFullCode.replace('.fullValue', '');
  //           const [tableField, tableSubfield] = tableFieldFullCode.split('.');
  //           if (tableField === splitField) {
  //             emptyRow[modifiedTableFieldFullCode] = '';
  //           } else {
  //             let values = regexedValues[tableField] || [];

  //             emptyRow[modifiedTableFieldFullCode] = values.map((item: any) => item[tableSubfield] || '').join(' | ');
  //           }
  //         });

  //         this.marcSearchService.filteredResults.push(emptyRow);
  //       }
  //     } else {
  //       // Bez splitování
  //       const newRow: any = { index: originalIndex };
  //       updatedTableFields.forEach(tableFieldFullCode => {
  //         const [fieldMain, fieldSub] = tableFieldFullCode.split('.');
  //         const values = regexedValues[fieldMain] || [];

  //         const modifiedTableFieldFullCode = tableFieldFullCode.replace('.fullValue', '');
  //         newRow[modifiedTableFieldFullCode] = values.map((item: any) => item[fieldSub] || '').join(' | ');

  //       });

  //       if (Object.values(newRow).some(value => value !== '')) {
  //         this.marcSearchService.filteredResults.push(newRow);
  //       }
  //     }
  //     // 3. Splitování hodnot
  //     // if (splitField) {
  //     //   const splitFieldType = determineFieldType(extractFieldCode(splitField));
  //     //   const effectiveSplitSubfield =
  //     //     splitSubfield || (splitFieldType === 'cf' ? 'fullValue' : undefined);

  //     //   const allSplitValues = (regexedValues[splitField] || []) as Array<Record<string, string>>;

  //     //   // Je na split sloupci aktivní regex?
  //     //   // (u CF bez subpole používáme '.fullValue', jinak konkrétní subpole)
  //     //   const splitRegexKey = effectiveSplitSubfield
  //     //     ? `${splitField}.${effectiveSplitSubfield}`
  //     //     : undefined;
  //     //   const hasSplitRegex = !!(splitRegexKey && this.columnRegexes[splitRegexKey]);

  //     //   // Pokud je aktivní regex, vyhoď opakování, která po "2. Filtraci" skončila prázdná
  //     //   const filteredSplitValues = hasSplitRegex
  //     //     ? allSplitValues.filter(v => (v?.[effectiveSplitSubfield!] ?? '') !== '')
  //     //     : allSplitValues;

  //     //   // Pokud po filtraci něco zbylo → renderuj jen to.
  //     //   // Pokud nezbylo nic (nebo opakování vůbec nejsou) → jeden prázdný řádek.
  //     //   const valuesToRender = filteredSplitValues;

  //     //   if (valuesToRender.length > 0) {
  //     //     valuesToRender.forEach((splitItem: any) => {
  //     //       const splitRow: any = { index: originalIndex };

  //     //       updatedTableFields.forEach(tableFieldFullCode => {
  //     //         const [tableField, tableSubfield] = tableFieldFullCode.split('.');
  //     //         const modifiedKey = tableFieldFullCode.replace('.fullValue', '');

  //     //         if (tableField === splitField) {
  //     //           const cellVal = effectiveSplitSubfield
  //     //             ? (splitItem[effectiveSplitSubfield] || '')
  //     //             : '';
  //     //           splitRow[modifiedKey] = cellVal;
  //     //         } else {
  //     //           const values = regexedValues[tableField] || [];
  //     //           splitRow[modifiedKey] = values
  //     //             .map((item: any) => item[tableSubfield] || '')
  //     //             .join(' | ');
  //     //         }
  //     //       });

  //     //       this.marcSearchService.filteredResults.push(splitRow);
  //     //     });
  //     //   } else {
  //     //     // Jeden prázdný řádek, když žádné opakování nesplnilo podmínku
  //     //     const emptyRow: any = { index: originalIndex };

  //     //     updatedTableFields.forEach(tableFieldFullCode => {
  //     //       const [tableField, tableSubfield] = tableFieldFullCode.split('.');
  //     //       const modifiedKey = tableFieldFullCode.replace('.fullValue', '');

  //     //       if (tableField === splitField) {
  //     //         emptyRow[modifiedKey] = '';
  //     //       } else {
  //     //         const values = regexedValues[tableField] || [];
  //     //         emptyRow[modifiedKey] = values
  //     //           .map((item: any) => item[tableSubfield] || '')
  //     //           .join(' | ');
  //     //       }
  //     //     });

  //     //     this.marcSearchService.filteredResults.push(emptyRow);
  //     //   }
  //     // } else {
  //     //   // Bez splitování (beze změny)
  //     //   const newRow: any = { index: originalIndex };
  //     //   updatedTableFields.forEach(tableFieldFullCode => {
  //     //     const [fieldMain, fieldSub] = tableFieldFullCode.split('.');
  //     //     const values = regexedValues[fieldMain] || [];
  //     //     const modifiedKey = tableFieldFullCode.replace('.fullValue', '');
  //     //     newRow[modifiedKey] = values.map((item: any) => item[fieldSub] || '').join(' | ');
  //     //   });

  //     //   if (Object.values(newRow).some(value => value !== '')) {
  //     //     this.marcSearchService.filteredResults.push(newRow);
  //     //   }
  //     // }

  //   });
  //   console.log(this.marcSearchService.filteredResults);

  // }


  // prepareFilteredResults(): void {
  //   this.marcSearchService.filteredResults = [];

  //   // ---- helper: srovná kód sloupce
  //   // - odstraní náhodnou koncovou tečku ("cf_008.")
  //   // - u CF bez subpole sjednotí na ".fullValue" (např. "cf_008.fullValue")
  //   const normalizeFullCode = (code: string): string => {
  //     if (!code) return code;
  //     if (code.endsWith('.')) code = code.slice(0, -1);
  //     const [main, sub] = code.split('.');
  //     const isCF = determineFieldType(extractFieldCode(main)) === 'cf';
  //     return isCF && !sub ? `${main}.fullValue` : code;
  //   };

  //   // split nastavení
  //   const rawSplitField = this.marcSearchService.splitByFullCode?.split('.')[0];
  //   const rawSplitSub = this.marcSearchService.splitByFullCode?.split('.')[1];

  //   // normalizované kódy sloupců v tabulce
  //   const updatedTableFields = this.marcSearchService.searchedQuery.tableFields
  //     .map(f => normalizeFullCode(f));

  //   this.marcSearchService.results.forEach((result, originalIndex) => {
  //     // regexedValues: { [df_245]: [ { a: '...', b: '...' }, ... ], [cf_008]: [ { fullValue: '...' } ] }
  //     const regexedValues: Record<string, Array<Record<string, string>>> = {};

  //     // 1) načtení hodnot ze záznamu do regexedValues
  //     updatedTableFields.forEach((tableFieldFullCode) => {
  //       const normFull = normalizeFullCode(tableFieldFullCode);
  //       const [tableField, tableSubfield] = normFull.split('.');
  //       const tableFieldType = determineFieldType(extractFieldCode(tableField));

  //       let fieldValues = result._source?.[tableField];
  //       if (!Array.isArray(fieldValues)) {
  //         fieldValues = fieldValues ? [fieldValues] : [];
  //       }

  //       if (tableFieldType === 'cf') {
  //         // u CF držíme vždy jeden objekt v poli -> [ { fullValue: '...' , ... případná indexová subpole } ]
  //         if (!regexedValues[tableField]) regexedValues[tableField] = [{}];

  //         fieldValues.forEach((item: any) => {
  //           // CF bez indexu => 'fullValue'
  //           if (tableSubfield === 'fullValue') {
  //             const v = (typeof item === 'string') ? item : (item ?? '');
  //             regexedValues[tableField][0]['fullValue'] = String(v);
  //           } else {
  //             // CF s indexy – použij tvůj helper
  //             const subfieldValue = this.getControlFieldValue(normFull, item);
  //             Object.entries(subfieldValue).forEach(([sub, val]) => {
  //               regexedValues[tableField][0][sub] = String(val ?? '');
  //             });
  //           }
  //         });

  //       } else {
  //         // DF – jedna položka pole = jeden objekt (kvůli splitování)
  //         if (!regexedValues[tableField]) regexedValues[tableField] = [];
  //         fieldValues.forEach((item: any, idx: number) => {
  //           if (!regexedValues[tableField][idx]) regexedValues[tableField][idx] = {};
  //           if (tableSubfield && item?.[tableSubfield] !== undefined) {
  //             regexedValues[tableField][idx][tableSubfield] = String(item[tableSubfield] ?? '');
  //           }
  //         });
  //       }

  //       // 2) filtrace přes regex na správném klíči
  //       const regexString = this.columnRegexes[normFull];
  //       if (regexString) {
  //         const regex = this.parseRegex(regexString);
  //         const keyForItem =
  //           (tableFieldType === 'cf' && tableSubfield === 'fullValue')
  //             ? 'fullValue'
  //             : tableSubfield;

  //         if (keyForItem) {
  //           regexedValues[tableField].forEach((obj: any) => {
  //             if (obj[keyForItem] !== undefined) {
  //               if (!regex.test(obj[keyForItem])) obj[keyForItem] = '';
  //             }
  //           });
  //         }
  //       }
  //     });

  //     // 3) Splitování hodnot
  //     if (rawSplitField) {
  //       const splitFieldType = determineFieldType(extractFieldCode(rawSplitField));
  //       const effectiveSplitSub = rawSplitSub || (splitFieldType === 'cf' ? 'fullValue' : undefined);
  //       const splitField = rawSplitField; // samostatná proměnná pro čitelnost

  //       const allSplitValues = (regexedValues[splitField] || []) as Array<Record<string, string>>;

  //       // je na split sloupci aktivní regex?
  //       const splitRegexKey = effectiveSplitSub ? `${splitField}.${effectiveSplitSub}` : undefined;
  //       const hasSplitRegex = !!(splitRegexKey && this.columnRegexes[normalizeFullCode(splitRegexKey)]);

  //       // pokud je aktivní regex, vyhoď opakování, která skončila prázdná
  //       const filteredSplitValues = hasSplitRegex
  //         ? allSplitValues.filter(v => (v?.[effectiveSplitSub!] ?? '') !== '')
  //         : allSplitValues;

  //       const valuesToRender = filteredSplitValues;

  //       if (valuesToRender.length > 0) {
  //         // vyrob řádek pro každé opakování, které prošlo filtrem
  //         valuesToRender.forEach((splitItem: any) => {
  //           const splitRow: any = { index: originalIndex };

  //           updatedTableFields.forEach(tableFieldFullCode => {
  //             const normFull = normalizeFullCode(tableFieldFullCode);
  //             const [tableField, tableSubfield] = normFull.split('.');
  //             const keyOut = normFull.replace('.fullValue', '');
  //             const values = regexedValues[tableField] || [];

  //             if (tableField === splitField) {
  //               // hodnota split subpole do buňky
  //               const cellVal = effectiveSplitSub
  //                 ? (splitItem[effectiveSplitSub] || '')
  //                 : '';
  //               splitRow[keyOut] = cellVal;
  //             } else {
  //               splitRow[keyOut] = values
  //                 .map((obj: any) => obj?.[tableSubfield] || '')
  //                 .join(' | ');
  //             }
  //           });

  //           this.marcSearchService.filteredResults.push(splitRow);
  //         });

  //       } else {
  //         // žádné opakování nesplnilo podmínku -> jeden prázdný řádek
  //         const emptyRow: any = { index: originalIndex };
  //         updatedTableFields.forEach(tableFieldFullCode => {
  //           const normFull = normalizeFullCode(tableFieldFullCode);
  //           const [tableField, tableSubfield] = normFull.split('.');
  //           const keyOut = normFull.replace('.fullValue', '');
  //           const values = regexedValues[tableField] || [];

  //           if (tableField === splitField) {
  //             emptyRow[keyOut] = '';
  //           } else {
  //             emptyRow[keyOut] = values
  //               .map((obj: any) => obj?.[tableSubfield] || '')
  //               .join(' | ');
  //           }
  //         });

  //         this.marcSearchService.filteredResults.push(emptyRow);
  //       }

  //     } else {
  //       // Bez splitu – jeden řádek na záznam
  //       const newRow: any = { index: originalIndex };
  //       updatedTableFields.forEach(tableFieldFullCode => {
  //         const normFull = normalizeFullCode(tableFieldFullCode);
  //         const [fieldMain, fieldSub] = normFull.split('.');
  //         const values = regexedValues[fieldMain] || [];
  //         const keyOut = normFull.replace('.fullValue', '');
  //         newRow[keyOut] = values.map((obj: any) => obj?.[fieldSub] || '').join(' | ');
  //       });

  //       if (Object.values(newRow).some(v => v !== '')) {
  //         this.marcSearchService.filteredResults.push(newRow);
  //       }
  //     }
  //   });
  // }

  prepareFilteredResults(): void {
    this.marcSearchService.filteredResults = [];

    // --- helper: normalizace kódu sloupce
    const normalizeFullCode = (code: string): string => {
      if (!code) return code;
      if (code.endsWith('.')) code = code.slice(0, -1);
      const [main, sub] = code.split('.');
      const isCF = determineFieldType(extractFieldCode(main)) === 'cf';
      return isCF && !sub ? `${main}.fullValue` : code;
    };

    // split nastavení
    const rawSplitField = this.marcSearchService.splitByFullCode?.split('.')[0];
    const rawSplitSub = this.marcSearchService.splitByFullCode?.split('.')[1];

    // normalizované kódy sloupců do tabulky
    const updatedTableFields = this.marcSearchService.searchedQuery.tableFields
      .map(f => normalizeFullCode(f));

    this.marcSearchService.results.forEach((result, originalIndex) => {
      // { df_700: [ { __idx:0, a:'', d:'' }, ... ], cf_008: [ { fullValue:'...' } ], ... }
      const regexedValues: Record<string, Array<Record<string, any>>> = {};

      // 1) načtení hodnot do regexedValues
      updatedTableFields.forEach((tableFieldFullCode) => {
        const normFull = normalizeFullCode(tableFieldFullCode);
        const [tableField, tableSubfield] = normFull.split('.');
        const tableFieldType = determineFieldType(extractFieldCode(tableField));

        let fieldValues = result._source?.[tableField];
        if (!Array.isArray(fieldValues)) {
          fieldValues = fieldValues ? [fieldValues] : [];
        }

        if (tableFieldType === 'cf') {
          if (!regexedValues[tableField]) regexedValues[tableField] = [{}];

          fieldValues.forEach((item: any) => {
            const s = (typeof item === 'string') ? item : String(item ?? '');

            if (tableSubfield === 'fullValue') {
              regexedValues[tableField][0]['fullValue'] = s;
            } else if (/^\d+$/.test(tableSubfield)) {
              // jeden index → jeden znak
              const idx = parseInt(tableSubfield, 10);
              const ch = (idx >= 0 && idx < s.length) ? s.charAt(idx) : '';
              regexedValues[tableField][0][tableSubfield] = ch;
            } else if (/^\d+-\d+$/.test(tableSubfield)) {
              // rozsah včetně konce
              const [fs, ts] = tableSubfield.split('-');
              let from = parseInt(fs, 10);
              let to = parseInt(ts, 10);
              if (isNaN(from)) from = 0;
              if (isNaN(to)) to = from;
              if (from < 0) from = 0;
              if (to < 0) to = 0;
              const start = Math.min(from, s.length);
              const end = Math.min(to + 1, s.length);
              const sub = end > start ? s.substring(start, end) : '';
              regexedValues[tableField][0][tableSubfield] = sub;
            } else {
              // fallback: celé pole
              regexedValues[tableField][0][tableSubfield] = s;
            }
          });

        } else {
          // DF – jedna položka pole = jeden objekt (kvůli splitování); hlídáme __idx
          if (!regexedValues[tableField]) regexedValues[tableField] = [];
          fieldValues.forEach((item: any, idx: number) => {
            if (!regexedValues[tableField][idx]) {
              regexedValues[tableField][idx] = { __idx: idx };
            } else if (regexedValues[tableField][idx]['__idx'] === undefined) {
              regexedValues[tableField][idx]['__idx'] = idx;
            }

            if (tableSubfield && item?.[tableSubfield] !== undefined) {
              regexedValues[tableField][idx][tableSubfield] = String(item[tableSubfield] ?? '');
            }
          });
        }

        // 2) filtrace regexem na správném klíči
        const regexString = this.columnRegexes[normFull];
        if (regexString) {
          const regex = this.parseRegex(regexString);
          const keyForItem =
            (tableFieldType === 'cf' && tableSubfield === 'fullValue')
              ? 'fullValue'
              : tableSubfield;

          if (keyForItem) {
            regexedValues[tableField].forEach((obj: any) => {
              if (obj[keyForItem] !== undefined) {
                if (!regex.test(obj[keyForItem])) obj[keyForItem] = '';
              }
            });
          }
        }
      });

      // 3) Splitování hodnot
      if (rawSplitField) {
        const splitFieldType = determineFieldType(extractFieldCode(rawSplitField));
        const effectiveSplitSub = rawSplitSub || (splitFieldType === 'cf' ? 'fullValue' : undefined);
        const splitField = rawSplitField;

        const allSplitValues = (regexedValues[splitField] || []) as Array<Record<string, any>>;

        // je na split sloupci aktivní regex?
        const splitRegexKey = effectiveSplitSub ? `${splitField}.${effectiveSplitSub}` : undefined;
        const hasSplitRegex = !!(splitRegexKey && this.columnRegexes[normalizeFullCode(splitRegexKey)]);

        // pokud je aktivní regex, vyhoď opakování, která skončila prázdná
        const filteredSplitValues = hasSplitRegex
          ? allSplitValues.filter(v => (v?.[effectiveSplitSub!] ?? '') !== '')
          : allSplitValues;

        const valuesToRender = filteredSplitValues;

        if (valuesToRender.length > 0) {
          valuesToRender.forEach((splitItem: any) => {
            const splitRow: any = { index: originalIndex };
            const baseIdx: number = typeof splitItem.__idx === 'number' ? splitItem.__idx : 0;

            updatedTableFields.forEach(tableFieldFullCode => {
              const normFull = normalizeFullCode(tableFieldFullCode);
              const [tableField, tableSubfield] = normFull.split('.');
              const keyOut = normFull.replace('.fullValue', '');
              const values = regexedValues[tableField] || [];

              if (tableField === splitField) {
                // stejný field jako split:
                if (effectiveSplitSub && tableSubfield === effectiveSplitSub) {
                  // samotný splitovaný sloupec
                  splitRow[keyOut] = splitItem[effectiveSplitSub] || '';
                } else {
                  // JINÉ podpole stejného DF pole → vezmi párové opakování podle baseIdx
                  const pair = values[baseIdx] || {};
                  splitRow[keyOut] = pair[tableSubfield] || '';
                }
              } else {
                // jiný field → klasicky slouč ' | '
                splitRow[keyOut] = values
                  .map((obj: any) => obj?.[tableSubfield] || '')
                  .join(' | ');
              }
            });

            this.marcSearchService.filteredResults.push(splitRow);
          });

        } else {
          // žádné opakování neprošlo → jeden prázdný řádek
          const emptyRow: any = { index: originalIndex };
          updatedTableFields.forEach(tableFieldFullCode => {
            const normFull = normalizeFullCode(tableFieldFullCode);
            const [tableField, tableSubfield] = normFull.split('.');
            const keyOut = normFull.replace('.fullValue', '');
            const values = regexedValues[tableField] || [];

            if (tableField === splitField) {
              emptyRow[keyOut] = '';
            } else {
              emptyRow[keyOut] = values
                .map((obj: any) => obj?.[tableSubfield] || '')
                .join(' | ');
            }
          });
          this.marcSearchService.filteredResults.push(emptyRow);
        }

      } else {
        // Bez splitu – jeden řádek na záznam
        const newRow: any = { index: originalIndex };
        updatedTableFields.forEach(tableFieldFullCode => {
          const normFull = normalizeFullCode(tableFieldFullCode);
          const [fieldMain, fieldSub] = normFull.split('.');
          const values = regexedValues[fieldMain] || [];
          const keyOut = normFull.replace('.fullValue', '');
          newRow[keyOut] = values.map((obj: any) => obj?.[fieldSub] || '').join(' | ');
        });

        if (Object.values(newRow).some(v => v !== '')) {
          this.marcSearchService.filteredResults.push(newRow);
        }
      }
    });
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

  onClickBack() {
    if (this.marcSearchService.visibleView === 'agg') {
      this.marcSearchService.setVisibleView('search');
    } else {
      this.marcSearchService.setVisibleView(this.marcSearchService.previousView);
    }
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
    const queryName = this.queryName.trim();
    if (queryName === '') {
      alert('Prosím, zadejte název dotazu.');
      return;
    }

    const copy = this.marcSearchService.deepCopyQuery(this.marcSearchService.searchedQuery);

    this.api.saveQuery(queryName, 'marc', copy).subscribe({
      next: (res) => {
        this.showSaveQueryDialog = false;
        this.showSavedQueryDialog = true;

        this.marcSearchService.addSavedQueryFromServer(res);

        setTimeout(() => (this.showSavedQueryDialog = false), 2000);
      },

      error: err => {
        console.error('Chyba při ukládání dotazu', err);
        alert('Dotaz se nepodařilo uložit. Zkuste to prosím znovu.');
      }
    });
  }

  // saveQuery() {
  //   const queryName = this.queryName.trim();
  //   if (queryName === '') {
  //     alert('Prosím, zadejte název dotazu.');
  //     return;
  //   }

  //   const copy = this.marcSearchService.deepCopyQuery(
  //     this.marcSearchService.searchedQuery
  //   );

  //   this.api.saveQuery(queryName, 'marc', copy).subscribe({
  //     next: () => {
  //       this.showSaveQueryDialog = false;
  //       this.showSavedQueryDialog = true;

  //       this.marcSearchService.refreshSavedMarcQueries();

  //       setTimeout(() => (this.showSavedQueryDialog = false), 2000);
  //     },
  //     error: err => {
  //       console.error('Chyba při ukládání dotazu', err);
  //       alert('Dotaz se nepodařilo uložit. Zkuste to prosím znovu.');
  //     }
  //   });
  // }

  toggleTools(idx: number, ev: MouseEvent): void {
    ev.stopPropagation();                    // nezavřeme hned v HostListeneru
    this.openHeaderIndex = this.openHeaderIndex === idx ? -1 : idx;
  }

  @HostListener('document:click', ['$event'])
  handleClick(event: MouseEvent) {
    const el = event.target as HTMLElement;

    if (el.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }

    if (
      this.openHeaderIndex !== -1 &&
      !el.closest('.tools')
    ) {
      this.openHeaderIndex = -1;
      this.editingField = null;
    }
  }


  @HostListener('document:keydown.enter', ['$event']) onEnterKey(event: KeyboardEvent) {
    this.dropdownService.isAnyDropdownOpen()
    if (this.showSaveQueryDialog) {
      this.saveQuery()
    }
  }

}
