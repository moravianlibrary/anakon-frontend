import { Injectable } from '@angular/core';
import { KrameriusValueType } from '../models/kramerius-query.model';

@Injectable({
  providedIn: 'root'
})
export class KrameriusTranslateService {

  constructor() { }

  public RULE_DEFINITIONS: Record<string, { valueType: KrameriusValueType, input: string }> = {
    'pid': { valueType: 'string', input: 'text' },
    'languages.facet': { valueType: 'string[]', input: 'dropdown' },
    'keywords.facet': { valueType: 'string[]', input: 'autocompleter' },
    'page.number': { valueType: 'number', input: 'number' },
    'modified': { valueType: 'date', input: 'date' },
    'collection_is_standalone': { valueType: 'boolean', input: 'toggle' },
  };
}
