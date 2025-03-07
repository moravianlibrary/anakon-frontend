import { Injectable } from '@angular/core';
import { MARCSearchField, MARCSearchSubfield } from '../models/marc-search.model';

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
    "100": {
      "field": "Autor",
      "a": "jméno",
      "d": "datum",
      "4": "role",
      "7": "číslo autority",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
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
    "245": {
      "field": "Titul",
      "a": "název",
      "b": "vedlejší název",
      "n": "číslo části",
      "p": "název části",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
    },
    "910": {
      "field": "Lokační údaje",
      "a": "sigla",
      "b": "signatura",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
    },
    "856": {
      "field": "Elektronická lokace",
      "u": "URL",
      "y": "popisek odkazu",
      "z": "poznámka",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
    },
    "260": {
      "field": "Nakladatelské údaje",
      "a": "místo vydání",
      "b": "nakladatel",
      "c": "datum vydání",
      "ind_1": "indikátor 1",
      "ind_2": "indikátor 2"
    }
  };

  constructor() { }

  parseFieldType(fullCode: string): string {
    const fieldType = fullCode.split('_');
    return fieldType[0];
  }

  parseFullCode(fullCode: string): { fieldCode: string, subfieldCode?: string } {
    const parts = this.splitFirstUnderscoreThenDot(fullCode);
    return {
      fieldCode: parts[1],
      subfieldCode: parts[2]
    };
  }

  splitFirstUnderscoreThenDot(fullCode: string): string[] {
    const firstUnderscoreIndex = fullCode.indexOf('_');
    const firstDotIndex = fullCode.indexOf('.');

    // Pokud tečka je před podtržítkem, rozdělíme pouze podle ní
    if (firstDotIndex !== -1 && (firstUnderscoreIndex === -1 || firstDotIndex < firstUnderscoreIndex)) {
      return fullCode.split('.');
    }

    // Pokud máme podtržítko, rozdělíme nejprve podle něj
    if (firstUnderscoreIndex !== -1) {
      const beforeUnderscore = fullCode.substring(0, firstUnderscoreIndex);
      const afterUnderscore = fullCode.substring(firstUnderscoreIndex + 1);

      // Pokud je v části za podtržítkem ještě tečka, rozdělíme i podle ní
      if (afterUnderscore.includes('.')) {
        return [beforeUnderscore, ...afterUnderscore.split('.')];
      }

      return [beforeUnderscore, afterUnderscore];
    }

    // Pokud nic nesedí, vrátíme původní string v poli
    return [fullCode];
  }



  getFieldName(fullCode: string, returnCode: boolean): string {
    const { fieldCode } = this.parseFullCode(fullCode);
    if (returnCode) {
      return fieldCode || fullCode;
    }
    return this.marcData[fieldCode]?.field || fieldCode || fullCode;
  }

  getSubfieldName(fullCode: string, returnCode: boolean): string {
    const fieldType = this.parseFieldType(fullCode);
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

  formatToMARCNotation(fullCode: string): string {
    const { fieldCode, subfieldCode } = this.parseFullCode(fullCode);
    return subfieldCode ? `${fieldCode}$${subfieldCode}` : fieldCode;
  }

  generateFieldValues(fieldCodes: { field: string, subfields: string[] }[]): MARCSearchField[] {
    return fieldCodes.map(({ field, subfields }) => {
      const fieldName = this.marcData[field]?.field || '';

      const marcSubfields = subfields.map(subfieldCode => {
        const subfieldName = this.marcData[field]?.[subfieldCode] || subfieldCode;
        return new MARCSearchSubfield(subfieldCode, subfieldName);
      });

      return new MARCSearchField(field, fieldName, marcSubfields);
    });
  }
}
