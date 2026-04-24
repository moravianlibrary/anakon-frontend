import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { PersistedQuery, QueryType } from '../../../../services/saved-queries-facade.service';
import { MARCTranslateService } from '../../../../services/marc-translate.service';
import { MARCQuery } from '../../../../models/marc-query.model';
import { KrameriusQuery } from '../../../../models/kramerius-query.model';
import { MarcSearchService } from '../../../../services/marc-search.service';

@Component({
  selector: 'app-saved-query-preview',
  templateUrl: './saved-query-preview.component.html',
  styleUrls: ['./saved-query-preview.component.scss']
})
export class SavedQueryPreviewComponent {
  @Input() isVisible = false;
  @Input() template?: PersistedQuery<any>;
  @Input() type!: QueryType;

  @Output() closePreview = new EventEmitter<void>();
  @Output() openInSearch = new EventEmitter<PersistedQuery<any>>();

  constructor(
    public marcTranslate: MARCTranslateService,
    public translate: TranslateService,
    public marcSearchService: MarcSearchService // PŘIDÁNO
  ) { }

  get isMarc(): boolean {
    return (this.type || '').startsWith('marc');
  }

  get marcQuery(): MARCQuery | null {
    return this.isMarc ? this.template?.query as MARCQuery : null;
  }

  get krameriusQuery(): KrameriusQuery | null {
    return !this.isMarc ? this.template?.query as KrameriusQuery : null;
  }

  // PŘIDÁNO: Oddělení kvantifikátorové skupiny
  get marcQuantifierGroup(): any {
    return this.marcQuery?.groups.find(g => g.isQuantifierGroup);
  }

  // PŘIDÁNO: Získání pouze normálních skupin
  get marcNormalGroups(): any[] {
    return this.marcQuery?.groups.filter(g => !g.isQuantifierGroup) || [];
  }

  close() {
    this.closePreview.emit();
  }

  openSearch() {
    if (this.template) {
      this.openInSearch.emit(this.template);
    }
  }

  getComparisonSymbol(comp: string): string {
    return comp === 'not-equals' ? '≠' : '=';
  }

  getExpandedValues(input: any, isExpanded: boolean): string[] {
    if (!input) return [];
    const text = String(input);

    if (!isExpanded) {
      return [text];
    }

    return text.split(/\r?\n/).filter(val => val.trim().length > 0);
  }
  formatKrameriusValue(value: any): string {
    if (value === null || value === undefined) return '';
    if (typeof value === 'object' && value.from !== undefined) {
      return `${value.from || '*'} - ${value.to || '*'}`;
    }
    return String(value);
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isVisible && (event.key === 'Escape' || event.key === 'Esc')) {
      this.close();
    }
  }
}