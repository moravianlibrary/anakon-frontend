import { Injectable } from '@angular/core';
import { StructuredDropdownGroup, StructuredDropdownItem } from '../models/structured-dropdown-group.model';
import { TranslateService } from '@ngx-translate/core';

@Injectable({
  providedIn: 'root'
})
export class MARCTranslateService {
  constructor(private translate: TranslateService) { }

  parseFullCode(fullCode: string): { fieldCode: string, subfieldCode?: string } {
    const parts = fullCode.split('.');
    return {
      fieldCode: parts[0],
      subfieldCode: parts[1]
    };
  }

  getFieldName(fullCode: string, showCodes: boolean): string {
    const fieldCode = (fullCode || '').split('.')[0].trim();

    if (!fieldCode) return '';

    if (showCodes) {
      return fieldCode;
    }

    const key = `marc.${fieldCode}.field`;
    const translated = this.translate.instant(key);

    if (translated && translated !== key) {
      return translated;
    }

    return fieldCode;
  }


  getSubfieldName(fullCode: string, showCodes: boolean): string {
    const m = (fullCode || '').match(/^([A-Za-z0-9]{3})\.(.+)$/);
    if (!m) return '';

    const field = m[1];
    const sub = m[2];

    if (showCodes) {
      return `$${sub}`;
    }

    if (sub.startsWith('ind')) {
      const keyField = `marc.${field}.${sub}`;
      const tField = this.translate.instant(keyField);
      if (tField && tField !== keyField) return tField;

      const keyGlobal = `marc.indicators.${sub}`;
      const tGlobal = this.translate.instant(keyGlobal);
      if (tGlobal && tGlobal !== keyGlobal) return tGlobal;

      const num = sub.replace('ind_', '');
      return `indikátor ${num}`;
    }

    const key = `marc.${field}.${sub}`;
    const translated = this.translate.instant(key);

    if (translated && translated !== key) {
      return translated;
    }

    return `$${sub}`;
  }

  getFieldKey(fullCode: string): string {
    const { fieldCode } = this.parseFullCode(fullCode);
    return fieldCode ? `marc.${fieldCode}.field` : '';
  }

  getSubfieldKey(fullCode: string): string {
    const { fieldCode, subfieldCode } = this.parseFullCode(fullCode);
    if (!subfieldCode) return '';
    return `marc.${fieldCode}.${subfieldCode}`;
  }


  getHeaderLabel(fullCodeWithType: string, showCodes: boolean): string {
    const fullCode = this.deleteFieldTypePrefix(fullCodeWithType) || '';

    const fieldForName = fullCode.split('.')[0] || fullCode;

    const fieldKeyOrCode = this.getFieldName(fieldForName, showCodes);
    const subKeyOrCode = this.getSubfieldName(fullCode, showCodes);

    if (showCodes) {
      return [fieldKeyOrCode, subKeyOrCode]
        .filter(Boolean)
        .join(' ');
    }

    const fieldLabel = fieldKeyOrCode
      ? this.translate.instant(fieldKeyOrCode)
      : '';

    const subLabel = subKeyOrCode
      ? this.translate.instant(subKeyOrCode)
      : '';

    return [fieldLabel, subLabel]
      .filter(Boolean)
      .join(' ');
  }

  deleteFieldTypePrefix(fullCode: string): string {
    return fullCode.replace(/^(df_|cf_)/, '');
  }

  getIndicatorOptions(fieldCode: string, subfieldCode: string): string[] {
    const field = (fieldCode || '').trim().toUpperCase();
    const sub = (subfieldCode || '').trim();

    const options: string[] = [];

    for (let i = 0; i <= 9; i++) {
      const v = String(i);

      const key = `marc.${field}.${sub}_values.${v}`;
      const t = this.translate.instant(key);

      if (t && t !== key) {
        options.push(`${v}     ${t}`);
      } else {
        options.push(v);
      }
    }

    return options;
  }


  generateStructuredGroups(codes: { field: string; subfields: string[] }[]): StructuredDropdownGroup[] {
    return codes.map(({ field, subfields }) => {
      const groupTitleKey = `marc.${field}.field`;

      const groupItems: StructuredDropdownItem[] = subfields.map(subfieldCode => {
        const itemTitleKey = `marc.${field}.${subfieldCode}`;
        return {
          title: itemTitleKey,
          code: subfieldCode,
          iconLeft: '',
          translate: true
        };
      });

      return {
        groupTitle: groupTitleKey,
        groupCode: field,
        iconLeft: '',
        groupItems,
        translate: true
      };
    });
  }

}
