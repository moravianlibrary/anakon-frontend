import { Injectable } from '@angular/core';
import { MARCSearchDataField, MARCSearchSubfield } from '../models/marc-search.model';
import { MarcSearchService } from './marc-search.service';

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
    "100": {
      "field": "Autor",
      "a": "jméno",
      "d": "datum",
      "4": "role",
      "7": "číslo autority"
    },
    "700": {
      "field": "Vedlejší autor",
      "a": "jméno",
      "d": "datum",
      "4": "role",
      "7": "číslo autority"
    },
    "245": {
      "field": "Titul",
      "a": "název",
      "b": "vedlejší název",
      "n": "číslo části",
      "p": "název části"
    },
    "910": {
      "field": "Lokační údaje",
      "a": "sigla",
      "b": "signatura"
    },
    "856": {
      "field": "Elektronická lokace",
      "u": "URL",
      "y": "popisek odkazu",
      "z": "poznámka"
    },
    "260": {
      "field": "Nakladatelské údaje",
      "a": "místo vydání",
      "b": "nakladatel",
      "c": "datum vydání"
    }
  };

  constructor() { }

  private parseFullCode(fullCode: string): { fieldCode: string, subfieldCode?: string } {
    const parts = fullCode.split(/[_\.]/);
    return {
      fieldCode: parts[1],
      subfieldCode: parts[2]
    };
  }

  getFieldName(fullCode: string): string {
    const { fieldCode } = this.parseFullCode(fullCode);
    return this.marcData[fieldCode]?.field || fieldCode || fullCode;
  }

  getSubfieldName(fullCode: string): string {
    const { fieldCode, subfieldCode } = this.parseFullCode(fullCode);
    if (!subfieldCode) return fullCode;
    return this.marcData[fieldCode]?.[subfieldCode] || `$${subfieldCode}`;
  }

  getCombinedName(fullCode: string): string {
    const fieldName = this.getFieldName(fullCode);
    const subfieldName = this.getSubfieldName(fullCode);
    return fieldName + ' ' + subfieldName;
  }

  formatToMARCNotation(fullCode: string): string {
    const { fieldCode, subfieldCode } = this.parseFullCode(fullCode);
    return subfieldCode ? `${fieldCode}$${subfieldCode}` : fieldCode;
  }

  generateFieldValues(fieldCodes: { field: string, subfields: string[] }[]): MARCSearchDataField[] {
    return fieldCodes.map(({ field, subfields }) => {
      const fieldName = this.marcData[field]?.field || '';

      const marcSubfields = subfields.map(subfieldCode => {
        const subfieldName = this.marcData[field]?.[subfieldCode] || subfieldCode;
        return new MARCSearchSubfield(subfieldCode, subfieldName);
      });

      return new MARCSearchDataField(field, fieldName, marcSubfields);
    });
  }
}
