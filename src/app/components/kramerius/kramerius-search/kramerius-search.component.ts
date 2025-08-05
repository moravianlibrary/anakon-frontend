import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { KrameriusSearchService } from '../../../services/kramerius-search.service';
import { KrameriusGroup, KrameriusRule } from '../../../models/kramerius-query.model';
import { DropdownService } from '../../../services/dropdown.service';
import { ApiKrameriusService } from '../../../services/api-kramerius.service';
import { catchError, forkJoin, map, of, tap } from 'rxjs';
import { KrameriusLibrary } from '../../../models/kramerius-library.model';
import { StructuredDropdownGroup } from '../../../models/structured-dropdown-group.model';
import { KrameriusTranslateService } from '../../../services/kramerius-translate.service';

@Component({
  selector: 'app-kramerius-search',
  templateUrl: './kramerius-search.component.html',
  styleUrl: './kramerius-search.component.scss'
})
export class KrameriusSearchComponent implements OnInit {

  @ViewChild('libraryFilterInput') libraryFilterInputElement!: ElementRef<HTMLInputElement>;

  showLibrariesDialog: boolean = false;
  libraryDialogSelectedLibrariesCopy: any[] = [];

  allLibrariesSelected: boolean = false;

  librariesDialogFilterInput: string = '';
  filteredLibraries: KrameriusLibrary[] = [];

  ruleKeyItems: StructuredDropdownGroup[] = [];
  ruleKeyAggItems: StructuredDropdownGroup[] = [];


  displayLibraryIndex = (library: KrameriusLibrary | undefined): string => {
    return library?.name || '';
  };

  displayRows = (row: string) => {
    return row;
  };

  trackByCode = (_: number, lib: KrameriusLibrary) => lib.code;

  structuredLibraries: StructuredDropdownGroup[] = [];

  constructor(
    public krameriusService: KrameriusSearchService,
    public dropdownService: DropdownService,
    public apiKramerius: ApiKrameriusService,
    public krTranslate: KrameriusTranslateService
  ) { }

  ngOnInit(): void {
    this.ruleKeyItems = this.krTranslate.getRuleKeyDropdownItems();

    this.ruleKeyAggItems = [
      {
        groupItems: [{
          groupItemTitle: this.krameriusService.krameriusIndexesName,
          groupItemCode: '',
          iconLeft: ''
        }]
      },
      ...this.krTranslate.getRuleKeyDropdownItemsByTypes(['dropdown', 'text', 'autocompleter'])
    ];

    this.krameriusService.allLibrariesLoaded$.subscribe(() => {
      this.structuredLibraries = this.convertLibrariesToDropdownGroups(this.krameriusService.allLoadedLibraries);
      this.allLibrariesSelected = this.krameriusService.selectedLibrariesData.length === this.krameriusService.allLoadedLibraries.length;
    });

    this.structuredLibraries = this.convertLibrariesToDropdownGroups(this.krameriusService.allLoadedLibraries);
  }

  convertLibrariesToDropdownGroups(libraries: KrameriusLibrary[]): StructuredDropdownGroup[] {
    return [
      {
        groupItems: libraries.map(lib => ({
          groupItemTitle: lib.name,
          groupItemCode: lib.code
        }))
      }
    ];
  }

  onChangeIndex(value: any) {
    this.krameriusService.query.modifiedAfterSearch = true;

    this.krameriusService.query.libraryCode = value.itemCode !== '' ? value.itemCode : value.groupCode;
    if (this.krameriusService.query.rows === this.krameriusService.krameriusIndexesName) {
      this.krameriusService.query.rows = '';
    }
    if (this.krameriusService.query.columns === this.krameriusService.krameriusIndexesName) {
      this.krameriusService.query.columns = '';
    }
  }

  onClearIndex() {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.libraryCode = '';

    if (this.krameriusService.query.rows === '' && this.krameriusService.query.columns !== this.krameriusService.krameriusIndexesName) {
      this.krameriusService.query.rows = this.krameriusService.krameriusIndexesName;
    }
  }

  onDateRangeChanged(event: { from: number | null; to: number | null; }) {
    // this.krameriusService.dateRangeChanged(event, 'year');
  }

  findRuleById(ruleId: string): KrameriusRule | undefined {
    for (const group of this.krameriusService.query.groups) {
      const rule = group.rules.find(r => r.id === ruleId);
      if (rule) {
        return rule;
      }
    }
    return undefined;
  }

  onAddGroup(openDropdown = true) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const newGroup: KrameriusGroup = {
      id: this.krameriusService.generateGroupUniqueId(),
      rules: [],
      operator: undefined
    };

    this.krameriusService.query.groups.push(newGroup);

    const groupWithOperator = this.krameriusService.query.groups.find(group => group.operator !== undefined);
    if (groupWithOperator && this.krameriusService.query.operator === undefined) {
      this.krameriusService.query.operator = groupWithOperator.operator === 'AND' ? 'OR' : 'AND';
    }

    if (this.krameriusService.query.operator === undefined && this.krameriusService.query.groups.length > 1) {
      this.krameriusService.query.operator = 'OR';
    }

    this.onAddRule(newGroup.id, openDropdown);
  }

  onRemoveGroup(groupId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.groups = this.krameriusService.query.groups.filter(group => group.id !== groupId);
    if (this.krameriusService.query.groups.length <= 1) {
      this.krameriusService.query.operator = undefined;
    }
  }


  onAddRule(groupId: string, openDropdown = true) {
    const ruleId = this.krameriusService.generateRuleUniqueId();
    this.krameriusService.query.modifiedAfterSearch = true;

    const newRule: KrameriusRule = new KrameriusRule(
      ruleId,
      '',
      'text',
      '',
      'text',
      'equals',
      false
    );

    const group = this.krameriusService.query.groups.find(group => group.id === groupId);

    if (group !== undefined) {
      group.rules.push(newRule);
      if (group.rules.length > 1 && group.operator === undefined) {
        group.operator = 'AND';
      }
    }

    if (openDropdown) {
      setTimeout(() => {
        this.dropdownService.openDropdown(ruleId);
      }, 0);
    }
  }


  onChangeRule(value: any, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.userSelected = true;
      rule.key = value;
    }
  }

  onRemoveRule(groupId: string, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const group = this.krameriusService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.rules = group.rules.filter(rule => rule.id !== ruleId);
      if (group.rules.length <= 1) {
        group.operator = undefined;
      }
    }
  }

  onChangeOperator(groupId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const group = this.krameriusService.query.groups.find(group => group.id === groupId);
    if (group) {
      group.operator = group.operator === 'AND' ? 'OR' : 'AND';
    }
  }

  onChangeQueryOperator() {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.operator = this.krameriusService.query.operator === 'AND' ? 'OR' : 'AND';
  }

  onEnterAutocompleterTerm(inputTerm: string, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = inputTerm;
    }
  }

  onEnterDropdownTerm(inputTerm: string, ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);

    if (rule) {
      rule.input = inputTerm;
    }
  }

  onChangeRows(value: any) {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.rows = value.itemTitle;
  }

  onClearRows() {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.rows = '';
  }

  onChangeCols(value: any) {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.columns = value.itemTitle;
  }


  onClearCols() {
    this.krameriusService.query.modifiedAfterSearch = true;
    this.krameriusService.query.columns = '';
  }

  onChangeComparison(ruleId: string) {
    this.krameriusService.query.modifiedAfterSearch = true;
    const rule = this.findRuleById(ruleId);
    const value = rule?.comparison === 'equals' ? 'not-equals' : 'equals';
    if (rule) {
      rule.comparison = value;
    }
  }

  onCancelQuery() {
    this.krameriusService.query = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      libraryCode: '',
      rows: this.krameriusService.krameriusIndexesName,
      librariesCodes: [],
      columns: '',
      tableFields: [],
      modifiedAfterSearch: false
    };

    this.krameriusService.searchedQuery = {
      id: 'new-query',
      created: '',
      lastModified: '',
      label: '',
      groups: [],
      operator: undefined,
      libraryCode: '',
      rows: this.krameriusService.krameriusIndexesName,
      librariesCodes: [],
      columns: '',
      tableFields: [],
      modifiedAfterSearch: false
    };
  }

  onSearch() {
    console.log(this.krameriusService.query);

    this.krameriusService.searchQuery();
  }

  isSelectedLibrary(library: any) {
    return this.libraryDialogSelectedLibrariesCopy.some((l) => library.code === l.code);
  }

  toggleDialogLibrary(library: any) {
    const index = this.libraryDialogSelectedLibrariesCopy.findIndex((l: any) => l.code === library.code);

    if (index === -1) {
      this.libraryDialogSelectedLibrariesCopy.push(library);
    }
    else {
      this.libraryDialogSelectedLibrariesCopy.splice(index, 1);
    }
  }

  onLibraryDialogInputChange(event: any) {
    let input = event.target.value;
    this.filterLibrariesInLibraryDialog(input);
  }

  filterLibrariesInLibraryDialog(input: string) {
    const lowerInput = input.toLowerCase().trim();

    this.filteredLibraries = this.krameriusService.allLoadedLibraries
      .filter((library) => {
        return (
          library.name?.toLowerCase().includes(lowerInput) ||
          library.sigla?.toLowerCase().includes(lowerInput) ||
          library.code?.toLowerCase().includes(lowerInput)
        );
      })
      .sort((a, b) => {
        const nameA = a.name?.toLowerCase() || '';
        const nameB = b.name?.toLowerCase() || '';
        return nameA.localeCompare(nameB);
      });
  }

  dialogLibraryToggleAllClicked(): void {
    if (this.allLibrariesSelected) {
      this.libraryDialogSelectedLibrariesCopy = [];
      this.allLibrariesSelected = false;
    } else {
      this.libraryDialogSelectedLibrariesCopy = [...this.krameriusService.allLoadedLibraries];
      this.allLibrariesSelected = true;
    }
  }

  onShowLibrariesDialog() {
    this.libraryDialogSelectedLibrariesCopy = [...this.krameriusService.selectedLibrariesData];
    this.filteredLibraries = ([...this.krameriusService.allLoadedLibraries]).sort((a, b) => {
      const nameA = a.name?.toLowerCase() || '';
      const nameB = b.name?.toLowerCase() || '';
      return nameA.localeCompare(nameB);
    });
    this.librariesDialogFilterInput = '';
    this.showLibrariesDialog = true;

    setTimeout(() => {
      this.libraryFilterInputElement?.nativeElement.focus();
    }, 0);
  }

  closeAnyDialog() {
    this.showLibrariesDialog = false;
  }

  onSaveLibraryDialogSelection(): void {
    this.krameriusService.saveLibraryDialogSelection(this.libraryDialogSelectedLibrariesCopy);
    this.closeAnyDialog();
  }

  onRuleKeySelected(value: any, ruleId: string): void {
    const rule = this.findRuleById(ruleId);
    const def = this.krTranslate.getDefinition(value.itemTitle);

    if (!rule || !def) { return; }

    rule.key = value.itemTitle;
    rule.inputType = def.inputType;
    rule.value = null;
    rule.comparison = 'equals';
    rule.userSelected = true;

    if (def.inputType === 'toggle') {
      rule.value = true;
    }

    /* ▸ Dropdown – předehraj dostupné hodnoty */
    if (def.valueSource === 'static') {

      this.krTranslate.loadValueOptions(def.code)
        .subscribe(opts => rule.valueOptions = opts || []);
    }
  }

  getAutocompleteLibraries(): KrameriusLibrary[] {
    if (this.krameriusService.query.libraryCode) {
      const lib = this.krameriusService.allLoadedLibraries
        .find(l => l.code === this.krameriusService.query.libraryCode);
      return lib ? [lib] : [];
    }
    return this.krameriusService.selectedLibrariesData;
  }

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    const clickedElement = event.target as HTMLElement;
    if (clickedElement.classList.contains('dialog-background')) {
      this.closeAnyDialog();
    }
  }
}
