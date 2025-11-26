import { Injectable } from '@angular/core';
import { StructuredDropdownGroup, StructuredDropdownItem } from '../models/structured-dropdown-group.model';
import { determineFieldType, extractFieldCode } from '../utils/marc-utils';
import { IndicatorOption } from '../models/marc-query.model';

interface MARCDefinition {
  [key: string]: {
    field: string;
    [subfield: string]: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class MARCTranslateService {
  public marcData: MARCDefinition = {
    "001": {
      "field": "ID"
    },
    "008": {
      "field": "008",
      "0-5": "Datum souboru",
      '6': 'Typ data',
      '7-10': 'Datum 1',
      '11-14': 'Datum 2',
      '15-17': 'Místo',
      '18-34': 'Specifikace dokumentu',
      '35-37': 'Jazyk',
      '38': 'Změněný záznam',
      '39': 'Zdroj katalogizace'
    },
    "015": {
      "field": "čČNB",
      "a": "Platné čČNB",
      'z': 'Neplatné čČNB'
    },
    "020": {
      "field": "ISBN",
      "a": "Platné ISBN",
      'z': 'Neplatné ISBN'
    },
    "100": {
      "field": "Autor",
      "a": "jméno",
      "d": "datum",
      "4": "role",
      "7": "číslo autority",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
    },
    "245": {
      "field": "Titul",
      "a": "název",
      "b": "vedlejší název",
      "n": "číslo části",
      "p": "název části",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
    },
    "260": {
      "field": "Nakladatelské údaje (AACR2)",
      "a": "místo vydání",
      "b": "nakladatel",
      "c": "datum vydání",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
    },
    "264": {
      "field": "Nakladatelské údaje (RDA)",
      "a": "místo vydání",
      "b": "nakladatel",
      "c": "datum vydání",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
    },
    "600": {
      "field": "Osobní jméno",
      "a": "Osobní jméno"
    },
    "610": {
      "field": "Jméno korporace",
      "a": "Jméno korporace"
    },
    "648": {
      "field": "Chronologický termín",
      "a": "Chronologický termín"
    },
    "650": {
      "field": "Věcné téma",
      "a": "Věcné téma"
    },
    "651": {
      "field": "Geografické jméno",
      "a": "Geografické jméno"
    },
    "655": {
      "field": "Žánr/forma",
      "a": "Žánr/forma"
    },
    "700": {
      "field": "Vedlejší autor",
      "a": "jméno",
      "d": "datum",
      "4": "role",
      "7": "číslo autority",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
    },
    "Z30": {
      "field": "Jednotka",
      "6": "Čárový kód"
    },
    "856": {
      "field": "Elektronická lokace",
      "u": "URL",
      "y": "popisek odkazu",
      "z": "poznámka",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
    },
    "910": {
      "field": "Lokační údaje",
      "a": "sigla",
      "b": "signatura",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
    }
  };

  private indicatorMap: {
    [fieldCode: string]: {
      [subfield in 'ind_1' | 'ind_2']?: { [value: string]: string };
    };
  } = {
      '264': {
        ind_2: {
          '0': 'Vytvoření/vznik',
          '1': 'Nakladatel',
          '2': 'Distributor',
          '3': 'Výrobce',
          '4': 'Údaje o autorských právech'
        }
      }
    };



  parseFullCode(fullCode: string): { fieldCode: string, subfieldCode?: string } {
    const parts = fullCode.split('.');
    return {
      fieldCode: parts[0],
      subfieldCode: parts[1]
    };
  }

  getFieldName(fullCode: string, returnCode: boolean): string {
    const { fieldCode } = this.parseFullCode(fullCode);
    if (returnCode) {
      return fieldCode || '';
    }
    return this.marcData[fieldCode]?.field || fieldCode || '';
  }

  getSubfieldName(fullCode: string, returnCode: boolean): string {
    const fieldType = determineFieldType((extractFieldCode(fullCode)));
    const { fieldCode, subfieldCode } = this.parseFullCode(fullCode);

    if (fieldType && fieldType === 'df' && subfieldCode) {
      if (returnCode) {
        return `$${subfieldCode}`;
      }
      if (subfieldCode === 'ind_1') {
        return 'indikátor 1'
      }
      if (subfieldCode === 'ind_2') {
        return 'indikátor 2'
      }
      return this.marcData[fieldCode]?.[subfieldCode] || `$${subfieldCode}`;
    }
    else if (fieldType && fieldType === 'cf') {

      if (subfieldCode) {
        if (returnCode) {
          return subfieldCode;
        }
        return this.marcData[fieldCode]?.[subfieldCode] || subfieldCode;
      } else {
        return '';
      }
    }

    if (!subfieldCode) return '';
    if (returnCode) {
      return `$${subfieldCode}`;
    }
    return this.marcData[fieldCode]?.[subfieldCode] || `$${subfieldCode}`;
  }

  getCombinedName(fullCode: string, returnCode: boolean): string {
    const fieldName = this.getFieldName(fullCode, returnCode);
    const subfieldName = this.getSubfieldName(fullCode, returnCode);
    if (subfieldName.length === 0 || subfieldName === '+') {
      return fieldName;
    }
    return fieldName + ' ' + subfieldName;
  }

  deleteFieldTypePrefix(fullCode: string): string {
    return fullCode.replace(/^(df_|cf_)/, '');
  }

  getIndicatorOptions(fieldCode: string, subfieldCode: string): string[] {
    const map = this.indicatorMap[fieldCode]?.[subfieldCode as 'ind_1' | 'ind_2'] ?? {};

    const options: string[] = [];

    for (let i = 0; i <= 9; i++) {
      const value = String(i);
      const name = map[value];

      if (name) {
        options.push(`${value}     ${name}`);
      } else {
        options.push(value);
      }
    }

    return options;
  }


  generateStructuredGroups(codes: { field: string; subfields: string[] }[]): StructuredDropdownGroup[] {
    return codes.map(({ field, subfields }) => {
      const groupTitle = this.marcData[field]?.field || field;

      const groupItems: StructuredDropdownItem[] = subfields.map(subfieldCode => {
        const itemTitle = this.marcData[field]?.[subfieldCode] || `$${subfieldCode}`;
        return {
          groupItemTitle: itemTitle,
          groupItemCode: subfieldCode,
          iconLeft: ''
        };
      });

      return {
        groupTitle: groupTitle,
        groupCode: field,
        iconLeft: '',
        groupItems: groupItems
      };
    });
  }
}
