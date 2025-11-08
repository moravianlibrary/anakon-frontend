import { Injectable } from '@angular/core';
import { RuleDefinition } from '../models/kramerius-query.model';
import { StructuredDropdownGroup, StructuredDropdownItem } from '../models/structured-dropdown-group.model';
import { Observable, map, of, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';


@Injectable({
  providedIn: 'root'
})
export class KrameriusTranslateService {

  private RULE_DEFINITIONS: RuleDefinition[] = [
    {
      title: 'Dostupnost',
      inputType: 'dropdown',
      valueType: 'string',
      code: 'accessibility',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          { groupItemTitle: 'Veřejné', groupItemCode: 'public' },
          { groupItemTitle: 'Neveřejné', groupItemCode: 'private' }
        ]
      }]
    },
    {
      title: 'accessibility',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          { groupItemTitle: 'Veřejné', groupItemCode: 'public' },
          { groupItemTitle: 'Neveřejné', groupItemCode: 'private' }
        ]
      }]
    },
    {
      title: 'Autor',
      inputType: 'autocompleter',
      valueType: 'string',
      code: 'authors.search',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false
    },
    {
      title: 'authors.facet',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'authors.search',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false
    },
    {
      title: 'authors',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'collection.desc',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'collection_is_standalone',
      inputType: 'toggle',
      valueType: 'boolean',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'contains_licenses',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "cro_readOnly",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "dnnto",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "dnntt",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkp_rml",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_pracovisteAV",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_public_contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_ustav_BU",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_ustav_FLU",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "mzk_public-contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "mzk_public-muo",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "not_accessible",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "only_in_library",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "onsite",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "onsite-sheetmusic",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "paying_users",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "public",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "public-muo",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkpk_onsite_digi",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkpk_onsite_kte301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkpk_public_contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "vse_CIKS",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'Obsahuje souřadnice',
      inputType: 'toggle',
      valueType: 'boolean',
      code: 'coords.bbox.center, coords.bbox.corner_ne, coords.bbox.corner_sw',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'coords.bbox.center',
      inputType: 'toggle',
      valueType: 'boolean',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'coords.bbox.corner_ne',
      inputType: 'toggle',
      valueType: 'boolean',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'coords.bbox.corner_sw',
      inputType: 'toggle',
      valueType: 'boolean',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'Číslo strany',
      inputType: 'text',
      valueType: 'string',
      code: 'page.number',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false,
    },
    {
      title: 'page.number',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false,
    },
    {
      title: 'Počet stran',
      inputType: 'number',
      valueType: 'int',
      code: 'count_page',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'count_page',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'count_track',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'created',
      inputType: 'date',
      valueType: 'date',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },

    {
      title: 'Den (OD - DO)',
      inputType: 'number',
      valueType: 'int',
      code: 'date_range_end.day, date_range_start.day',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'Měsíc (OD - DO)',
      inputType: 'number',
      valueType: 'int',
      code: 'date_range_end.month, date_range_start.month',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'Rok (OD - DO)',
      inputType: 'number',
      valueType: 'int',
      code: 'date_range_end.year, date_range_start.year',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'date_range_end.day',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: true,
    },
    {
      title: 'date_range_end.month',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: true,
    },
    {
      title: 'date_range_end.year',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: true,
    },
    {
      title: 'date_range_start.day',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: true,
    },
    {
      title: 'date_range_start.month',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: true,
    },
    {
      title: 'date_range_start.year',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: true,
    },
    {
      title: 'Datum',
      inputType: 'date',
      valueType: 'date',
      code: 'date.max, date.min',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'date.max',
      inputType: 'date',
      valueType: 'date',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'date.min',
      inputType: 'date',
      valueType: 'date',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'date.str',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'ddt',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'Donátor',
      inputType: 'dropdown',
      valueType: 'string',
      code: 'donator',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "eodopen",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ilnorway",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "norway",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "npo_mji",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "null",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "undefined",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'donator',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "eodopen",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ilnorway",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "norway",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "npo_mji",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "null",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "undefined",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'Formát souboru',
      inputType: 'dropdown',
      valueType: 'string',
      code: 'ds.img_full.mime',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "application/epub+zip",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "application/pdf",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "image/jp2",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "image/jpeg",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "image/png",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "image/svg+xml",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "image/vnd.djvu",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "jpeg",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'ds.img_full.mime',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "application/epub+zip",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "application/pdf",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "image/jp2",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "image/jpeg",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "image/png",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "image/svg+xml",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "image/vnd.djvu",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "jpeg",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'foster_parents.pids',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'full_indexation_in_progress',
      inputType: 'toggle',
      valueType: 'boolean',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'Žánr',
      inputType: 'autocompleter',
      valueType: 'string',
      code: 'genres.search',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false
    },
    {
      title: 'genres.facet',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'genres.search',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false
    },
    {
      title: 'Geografický název',
      inputType: 'autocompleter',
      valueType: 'string',
      code: 'geographic_names.search',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false
    },
    {
      title: 'geographic_names.facet',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'geographic_names.search',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false
    },
    {
      title: 'has_tiles',
      inputType: 'toggle',
      valueType: 'boolean',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'Čárový kód',
      inputType: 'text',
      valueType: 'string',
      code: 'id_barcode',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'id_barcode',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'čČNB',
      inputType: 'text',
      valueType: 'string',
      code: 'id_ccnb',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'id_ccnb',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'ISBN',
      inputType: 'text',
      valueType: 'string',
      code: 'id_isbn',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'id_isbn',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'ISMN',
      inputType: 'text',
      valueType: 'string',
      code: 'id_ismn',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'id_ismn',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'ISSN',
      inputType: 'text',
      valueType: 'string',
      code: 'id_issn',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'id_issn',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'OCLC',
      inputType: 'text',
      valueType: 'string',
      code: 'id_oclc',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'id_oclc',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'id_other',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'Systémové číslo',
      inputType: 'text',
      valueType: 'string',
      code: 'id_sysno',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'id_sysno',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'URN:NBN',
      inputType: 'text',
      valueType: 'string',
      code: 'id_urnnbn',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'id_urnnbn',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'UUID',
      inputType: 'text',
      valueType: 'string',
      code: 'id_uuid',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'id_uuid',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'in_collections',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'in_collections.direct',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'indexed',
      inputType: 'date',
      valueType: 'date',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: false
    },
    {
      title: 'indexer_version',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'Vydání výtisku',
      inputType: 'dropdown',
      valueType: 'string',
      code: 'issue.type.code',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,
      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "afternoon",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "corrected",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "evening",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "morning",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "normal",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "sequence_1",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "sequence_2",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "sequence_3",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "supplement",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'issue.type.code',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,
      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "afternoon",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "corrected",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "evening",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "morning",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "normal",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "sequence_1",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "sequence_2",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "sequence_3",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "supplement",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'issue.type.sort',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'Klíčové slovo',
      inputType: 'autocompleter',
      valueType: 'string',
      code: 'keywords.search',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false
    },
    {
      title: 'keywords.facet',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'keywords.search',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false
    },
    {
      title: 'Jazyk',
      inputType: 'dropdown',
      valueType: 'string',
      code: 'languages.facet',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true
    },
    {
      title: 'languages.facet',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true
    },
    {
      title: 'level',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'licenses',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,
      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "covid",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "cro_readOnly",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "dnnto",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "dnntt",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkp_rml",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkp_vcm",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_hmnm_zre",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_kkvhb_hbg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkji_jig001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkpe_peg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mktr_trg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkzr_zrg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mrmb_tre302",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mvji_jie301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mvtr",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirky_mza",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_pracovisteAV",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_public_contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_ustav_BU",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_ustav_FLU",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knihovnauk_muzeumul",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "license",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MLP_licence_for_e-book",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "mzk_public-contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "mzk_public-muo",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "not_accessible",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "only_in_library",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "onsite",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "onsite-sheetmusic",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "orphan",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "paying_users",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "public",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "public-muo",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "snk_limited_access",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "snk_only_in_archive",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkkl_mkkolin",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkpk_onsite_digi",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkpk_onsite_kte301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkpk_public_contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "undefined",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "vse_CIKS",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'licenses_of_ancestors',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,
      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "covid",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "cro_readOnly",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "dnnto",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "dnntt",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkp_rml",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkp_vcm",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_hmnm_zre",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_kkvhb_hbg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkji_jig001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkpe_peg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mktr_trg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkzr_zrg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mrmb_tre302",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mvji_jie301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirky_mza",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_pracovisteAV",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_public_contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_ustav_BU",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_ustav_FLU",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knihovnauk_muzeumul",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "license",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "limited_access",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MLP_licence_for_e-book",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "mzk_public-contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "mzk_public-muo",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "only_in_library",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "onsite",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "onsite-sheetmusic",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "orphan",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "paying_users",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "public",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "public-muo",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "snk_limited_access",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "snk_only_in_archive",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkkl_mkkolin",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkpk_onsite_digi",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkpk_onsite_kte301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkpk_public_contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "undefined",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "vse_CIKS",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'Licence',
      inputType: 'dropdown',
      valueType: 'string',
      code: 'licenses.facet',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,
      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "dnnto",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "dnntt",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkp_rml",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkp_vcm",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_hmnm_zre",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_kkvhb_hbg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkji_jig001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkpe_peg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mktr_trg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkzr_zrg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mrmb_tre302",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mvji_jie301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mvtr",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirky_mza",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_pracovisteAV",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_public_contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_ustav_BU",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_ustav_FLU",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knihovnauk_muzeumul",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MLP_licence_for_e-book",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "mzk_public-contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "mzk_public-muo",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "not_accessible",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "only_in_library",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "onsite",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "onsite-sheetmusic",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "orphan",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "paying_users",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "public",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "snk_limited_access",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "snk_only_in_archive",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkkl_mkkolin",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "undefined",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "vse_CIKS",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'licenses.facet',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,
      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "dnnto",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "dnntt",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkp_rml",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkp_vcm",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_hmnm_zre",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_kkvhb_hbg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkji_jig001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkpe_peg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mktr_trg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mkzr_zrg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mrmb_tre302",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mvji_jie301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirka_mvtr",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "kkvhb_sbirky_mza",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_pracovisteAV",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_public_contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_ustav_BU",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knav_ustav_FLU",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "knihovnauk_muzeumul",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MLP_licence_for_e-book",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "mzk_public-contract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "mzk_public-muo",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "not_accessible",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "only_in_library",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "onsite",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "onsite-sheetmusic",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "orphan",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "paying_users",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "public",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "snk_limited_access",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "snk_only_in_archive",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "svkkl_mkkolin",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "undefined",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "vse_CIKS",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'mdt',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
    },
    {
      title: 'Model',
      inputType: 'dropdown',
      valueType: 'string',
      code: 'model',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,
      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "Archiválie",
            "groupItemCode": "archive",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Článek",
            "groupItemCode": "article",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "clippingsvolume",
            "groupItemCode": "clippingsvolume",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Sbírka",
            "groupItemCode": "collection",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Konvolut",
            "groupItemCode": "convolute",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Grafika",
            "groupItemCode": "graphic",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Kapitola",
            "groupItemCode": "chapter",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Vnitřní část",
            "groupItemCode": "internalpart",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Rukopis",
            "groupItemCode": "manuscript",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Mapa",
            "groupItemCode": "map",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Kniha",
            "groupItemCode": "monograph",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Část svazku",
            "groupItemCode": "monographunit",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "museumExhibit",
            "groupItemCode": "museumExhibit",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ndkchapter",
            "groupItemCode": "ndkchapter",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Strana",
            "groupItemCode": "page",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Periodikum",
            "groupItemCode": "periodical",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Výtisk",
            "groupItemCode": "periodicalitem",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Ročník",
            "groupItemCode": "periodicalvolume",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Obrázek",
            "groupItemCode": "picture",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Hudebnina",
            "groupItemCode": "sheetmusic",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Zvukové nahrávky",
            "groupItemCode": "soundrecording",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Sound Unit",
            "groupItemCode": "soundunit",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Příloha",
            "groupItemCode": "supplement",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Nahrávka",
            "groupItemCode": "track",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'model',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,
      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "Archiválie",
            "groupItemCode": "archive",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Článek",
            "groupItemCode": "article",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "clippingsvolume",
            "groupItemCode": "clippingsvolume",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Sbírka",
            "groupItemCode": "collection",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Konvolut",
            "groupItemCode": "convolute",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Grafika",
            "groupItemCode": "graphic",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Kapitola",
            "groupItemCode": "chapter",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Vnitřní část",
            "groupItemCode": "internalpart",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Rukopis",
            "groupItemCode": "manuscript",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Mapa",
            "groupItemCode": "map",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Kniha",
            "groupItemCode": "monograph",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Kniha",
            "groupItemCode": "monographunit",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "museumExhibit",
            "groupItemCode": "museumExhibit",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ndkchapter",
            "groupItemCode": "ndkchapter",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Strana",
            "groupItemCode": "page",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Periodikum",
            "groupItemCode": "periodical",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Výtisk",
            "groupItemCode": "periodicalitem",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Ročník",
            "groupItemCode": "periodicalvolume",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Obrázek",
            "groupItemCode": "picture",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Hudebnina",
            "groupItemCode": "sheetmusic",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Zvukové nahrávky",
            "groupItemCode": "soundrecording",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Sound Unit",
            "groupItemCode": "soundunit",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Příloha",
            "groupItemCode": "supplement",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Nahrávka",
            "groupItemCode": "track",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'modified',
      inputType: 'date',
      valueType: 'date',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'own_model_path',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'own_parent.model',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,
      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "Archiválie",
            "groupItemCode": "archive",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Článek",
            "groupItemCode": "article",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "clippingsvolume",
            "groupItemCode": "clippingsvolume",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Konvolut",
            "groupItemCode": "convolute",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Grafiky",
            "groupItemCode": "graphic",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Rukopis",
            "groupItemCode": "manuscript",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Mapa",
            "groupItemCode": "map",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Kniha",
            "groupItemCode": "monograph",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Kniha",
            "groupItemCode": "monographunit",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "museumExhibit",
            "groupItemCode": "museumExhibit",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ndkeperiodical",
            "groupItemCode": "ndkeperiodical",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Periodikum",
            "groupItemCode": "periodical",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Výtisk",
            "groupItemCode": "periodicalitem",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Ročník",
            "groupItemCode": "periodicalvolume",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Obrázek",
            "groupItemCode": "picture",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Hudebniny",
            "groupItemCode": "sheetmusic",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Zvukové nahrávky",
            "groupItemCode": "soundrecording",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Sound Unit",
            "groupItemCode": "soundunit",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Příloha",
            "groupItemCode": "supplement",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'own_parent.pid',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'own_parent.title',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,

    },
    {
      title: 'own_pid_path',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'page.index',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'page.number',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'Pozice strany',
      inputType: 'dropdown',
      valueType: 'string',
      code: 'page.placement',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "Vlevo",
            "groupItemCode": "left",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Vpravo",
            "groupItemCode": "right",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Jednotlivě",
            "groupItemCode": "single",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'page.placement',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "Vlevo",
            "groupItemCode": "left",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Vpravo",
            "groupItemCode": "right",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Jednotlivě",
            "groupItemCode": "single",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'Typ strany',
      inputType: 'dropdown',
      valueType: 'string',
      code: 'page.type',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "abstract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "advertisement",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Advertisement",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "anotation",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "appendix",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Appendix",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "backCover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BackCover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "backEndpaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "backEndPaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BackEndpaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BackEndPaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "backEndSheet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BackEndSheet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "backJacket",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "bibliographicalPortrait",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BibliographicalPortrait",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "bibliography",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Bibliography",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "blank",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Blank",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "booklet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "calibrationTable",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "case",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "colophon",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "cover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Cover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CustomInclude",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "dedication",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Dedication",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "edge",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Edge",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "editorial",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "errata",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Errata",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "flyLeaf",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Flyleaf",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FlyLeaf",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ForeWord",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "fragmentsOfBookbinding",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontcover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontCover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontCover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontEndpaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontEndPaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontEndpaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontEndPaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontEndSheet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontEndSheet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontispiece",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Frontispiece",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontJacket",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontJacket",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontPage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Hrbet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "illustration",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Illustration",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "imgDisc",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "impressum",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Impressum",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "imprimatur",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Imprimatur",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "index",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Index",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "interview",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "introduction",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Introduction",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "jacket",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Jacket",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "listOfIllustrations",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ListOfIllustrations",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "listOfMaps",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ListOfMaps",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "listOfSupplements",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "listOfTables",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ListOfTables",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "manuscriptNotes",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "map",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Map",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "news",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NEZNAMY",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "normalpage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "normalPage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NormalPage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "obituary",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Prední prídeští",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Prední strana desek",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "preface",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Preface",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Rejstrík",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "review",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "sheetmusic",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "sheetMusic",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Sheetmusic",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "spine",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Spine",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "supplement",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "table",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Table",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "tableofcontents",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "tableOfContents",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TableOfContents",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "titlepage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "titlePage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TitlePage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Zadní prídeští",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'page.type',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "abstract",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "advertisement",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Advertisement",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "anotation",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "appendix",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Appendix",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "backCover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BackCover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "backEndpaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "backEndPaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BackEndpaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BackEndPaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "backEndSheet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BackEndSheet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "backJacket",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "bibliographicalPortrait",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BibliographicalPortrait",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "bibliography",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Bibliography",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "blank",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Blank",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "booklet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "calibrationTable",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "case",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "colophon",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "cover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Cover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CustomInclude",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "dedication",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Dedication",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "edge",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Edge",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "editorial",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "errata",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Errata",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FlyLea",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "flyLeaf",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Flyleaf",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FlyLeaf",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ForeWord",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "fragmentsOfBookbinding",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontcover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontCover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontCover",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontEndpaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontEndPaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontEndpaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontEndPaper",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontEndSheet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontEndSheet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontispiece",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Frontispiece",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "frontJacket",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontJacket",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FrontPage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Hrbet",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "illustration",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Illustration",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "imgDisc",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "impressum",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Impressum",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "imprimatur",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Imprimatur",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "index",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Index",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "interview",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "introduction",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Introduction",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "jacket",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Jacket",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "listOfIllustrations",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ListOfIllustrations",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "listOfMaps",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ListOfMaps",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "listOfSupplements",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "listOfTables",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ListOfTables",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "manuscriptNotes",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "map",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Map",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "news",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NEZNAMY",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "normalpage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "normalPage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NormalPage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "obituary",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Prední prídeští",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Prední strana desek",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "preface",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Preface",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Rejstrík",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "review",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "sheetmusic",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "sheetMusic",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Sheetmusic",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "spine",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Spine",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "supplement",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "table",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Table",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "tableofcontents",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "tableOfContents",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TableOfContents",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "titlepage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "titlePage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TitlePage",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TitlePge",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Zadní prídeští",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'Název části',
      inputType: 'autocompleter',
      valueType: 'string',
      code: 'part.name',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,

    },
    {
      title: 'part.name',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,

    },
    {
      title: 'part.number.sort',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'Číslo části',
      inputType: 'autocompleter',
      valueType: 'string',
      code: 'part.number.str',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,

    },
    {
      title: 'part.number.str',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,

    },
    {
      title: 'Místo uložení',
      inputType: 'dropdown',
      valueType: 'string',
      code: 'physical_locations.facet',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          {
            "groupItemTitle": "",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": " ABB059",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "000122229",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_ABK",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_AKW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_BFW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_BMA",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_DBGK",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_DBSBG",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_DLI",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_DSP",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_DUK",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_DWEW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_FHB",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_KLK",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_LKL",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_MCAB",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_MUL",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_MUW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_OEAW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_OEMA",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_OGB",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_OMFV",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_ONB",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_OOELB",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_PARL",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_SAD",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_SFP",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_SLA",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_SMS",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_STFTHLGKR_BIB",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_TUG",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_TUW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_UBAW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_UBBW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_UBG",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_UBI",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_UBK",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_UBL",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_UBMS",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_UBMW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_UBS",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_UBW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_VBK",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_VUW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_WIENB",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "43ACC_WUW",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA 007",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA000",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA001 ",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA003",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA004",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA0047",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA006",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA007",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA008",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA009",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA010",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA011",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA012",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA013",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA07",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABA100",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABAO13",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB002",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB005",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB015",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB018",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB019",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB030",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB036",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB045",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB048",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB051",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB059",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB060",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB083",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABB085",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABC013",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABC039",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABC135",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD005",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD006",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD020",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD025",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD027",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD064",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD065",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD103",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD107",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD113",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABD186",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE 301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE 459",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE01",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE045",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE050",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE135",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE190",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE304",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE308",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE309",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE310",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE311",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE315",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE320",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE323",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE324",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE336",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE343",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE367",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE400",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE448",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE459",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABE461",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABG 001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ABG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Akadémia umení v Banskej Bystrici",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "B",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BA013",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BAO001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BEE001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BEG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BEO801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BK",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BKG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BKG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BNE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BNG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BNG501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOA001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOA002",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOA003",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOB007",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOD001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOD0022",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOD006",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOD010",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOD022",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOE001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOE016",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOE303",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOE310",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOE801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOE802",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOE950",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BOG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BRG503",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "BVE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CBA001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CBD007",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CBE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CBE303",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CLE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CLG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CRG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CVE001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CVG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CZ-CbJVK",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CZ-PlERL",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Československo",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "DCG302",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "DCG501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "DCG503",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "etravel",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FMG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "FMG504",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ger",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HBE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HBE304",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "hbg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HBG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HBG003",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HKA001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HKA001/1982",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HKA001/2003",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HKa01",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HKE302",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HKG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HOE801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "HOE802",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CHE302",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CHE702",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CHE801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "CHG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "I-500 963/1993",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Ingolstadt",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JCE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JCE301/1922",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JCG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JCG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JHE002",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JHE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JHG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JHG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JID501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JIE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JIE303",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JIE801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JIG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JIG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JIG503",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "JNG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KAG501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KAG503",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KHE303",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KHE304",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KHG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KIS3GMS",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KLE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KLG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KLG002",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KME301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KME302",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KME450",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KMG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KOE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KOE801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KOG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KTE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KTG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KTG501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KTG503",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KVE303",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KVG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "KVG501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "LIA001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "LID001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Lidická - Regionální oddělení",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "LIE303",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "LIE304",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "LNE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "LNG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "LNG501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MB",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MBE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MBG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MEE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MEG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MOE002",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MOG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MOG501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MT001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "MT01",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "N",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NAE502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NAE802",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NAG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NAG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NAG950",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "National Library of Sweden",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NBE801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NBG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NBG501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NJG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "NJG505",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OLa001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OLA001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OLE303",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OLE304",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OLG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OPD001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OPE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OPG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OPG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "origin",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OSA001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OSD001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OSE305",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "OSG002",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PAD001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PAE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PAE303",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PAG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PBE302",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PBG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PBG501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PEE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PEG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PEG501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PEG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PNA001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PND002",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PNE303",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PNE305",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PNG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PRG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PTG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "PVG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "RKE801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "RKG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ROE001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ROE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ROG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Slovenská národná knižnica",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Slovenská národná knižnica v Martine",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "SME801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "SMG506",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "snk",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "SNK",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "SNK 10000",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "snkburkfra",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "snkrbvumm",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "SOE801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "SOG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "STG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "SUG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "SVE803",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "SVE951",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "SVKKK 900000",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Štátna vedecká knižnica v Banskej Bystrici",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Štátna vedecká knižnica v Prešove",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TAE001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TAE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TAE801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TAE803",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TAG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TPG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TRE303",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TRE801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TRG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TUE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TUE801",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "TUG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "UHE802",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "UHG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "UKB 300000",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ULC003",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ULD001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ULE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ULG0001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ULG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Universitätsbibliothek Greifswald",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Universitätsbibliothek Regensburg",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "UOE803",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "UOG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "UOG502",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "UOG505",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "UOG507",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "VKOL",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "Vlastivědné muzeum Kyjov - Knihovna",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "VSG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "VSG501",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "VYG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ZLE302",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ZLG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ZNE450",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ZNG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ZRE301",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ZRE802",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ZRE804",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ZRg001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ZRG001",
            "groupItemCode": "",
            "iconLeft": ""
          },
          {
            "groupItemTitle": "ZRG503",
            "groupItemCode": "",
            "iconLeft": ""
          }
        ]
      }]
    },
    {
      title: 'pid',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'pid_paths',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'Místo vydání',
      inputType: 'autocompleter',
      valueType: 'string',
      code: 'publication_places.search',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false

    },
    {
      title: 'publication_places.facet',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,

    },
    {
      title: 'publication_places.search',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false

    },
    {
      title: 'Nakladatel',
      inputType: 'autocompleter',
      valueType: 'string',
      code: 'publishers.search',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false

    },
    {
      title: 'publishers.facet',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,

    },
    {
      title: 'publishers.search',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false

    },
    {
      title: 'rels_ext_index.sort',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
    {
      title: 'Root model',
      inputType: 'dropdown',
      valueType: 'string',
      code: 'root.model',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          { groupItemTitle: 'Archiválie', groupItemCode: 'archive' },
          { groupItemTitle: 'Článek', groupItemCode: 'article' },
          { groupItemTitle: 'clippingsvolume', groupItemCode: 'clippingsvolume' },
          { groupItemTitle: 'Sbírka', groupItemCode: 'collection' },
          { groupItemTitle: 'Konvolut', groupItemCode: 'convolute' },
          { groupItemTitle: 'Grafiky', groupItemCode: 'graphic' },
          { groupItemTitle: 'Vnitřní část', groupItemCode: 'internalpart' },
          { groupItemTitle: 'Rukopisy', groupItemCode: 'manuscript' },
          { groupItemTitle: 'Mapa', groupItemCode: 'map' },
          { groupItemTitle: 'Kniha', groupItemCode: 'monograph' },
          { groupItemTitle: 'Kniha', groupItemCode: 'monographunit' },
          { groupItemTitle: 'museumExhibit', groupItemCode: 'museumExhibit' },
          { groupItemTitle: 'ndkeperiodical', groupItemCode: 'ndkeperiodical' },
          { groupItemTitle: 'Strana', groupItemCode: 'page' },
          { groupItemTitle: 'Periodikum', groupItemCode: 'periodical' },
          { groupItemTitle: 'Výtisk', groupItemCode: 'periodicalitem' },
          { groupItemTitle: 'Ročník', groupItemCode: 'periodicalvolume' },
          { groupItemTitle: 'Obrázek', groupItemCode: 'picture' },
          { groupItemTitle: 'Hudebniny', groupItemCode: 'sheetmusic' },
          { groupItemTitle: 'Zvukové nahrávky', groupItemCode: 'soundrecording' },
          { groupItemTitle: 'Sound Unit', groupItemCode: 'soundunit' },
          { groupItemTitle: 'Příloha', groupItemCode: 'supplement' },
          { groupItemTitle: 'Nahrávka', groupItemCode: 'track' },
        ]
      }]
    },
    {
      title: 'root.model',
      inputType: 'dropdown',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'static',
      isRange: false,
      isAgg: true,

      staticOptions: [{
        groupItems: [
          { groupItemTitle: 'Archiválie', groupItemCode: 'archive' },
          { groupItemTitle: 'Článek', groupItemCode: 'article' },
          { groupItemTitle: 'clippingsvolume', groupItemCode: 'clippingsvolume' },
          { groupItemTitle: 'Sbírka', groupItemCode: 'collection' },
          { groupItemTitle: 'Konvolut', groupItemCode: 'convolute' },
          { groupItemTitle: 'Grafiky', groupItemCode: 'graphic' },
          { groupItemTitle: 'Vnitřní část', groupItemCode: 'internalpart' },
          { groupItemTitle: 'Rukopisy', groupItemCode: 'manuscript' },
          { groupItemTitle: 'Mapa', groupItemCode: 'map' },
          { groupItemTitle: 'Kniha', groupItemCode: 'monograph' },
          { groupItemTitle: 'Kniha', groupItemCode: 'monographunit' },
          { groupItemTitle: 'museumExhibit', groupItemCode: 'museumExhibit' },
          { groupItemTitle: 'ndkeperiodical', groupItemCode: 'ndkeperiodical' },
          { groupItemTitle: 'Strana', groupItemCode: 'page' },
          { groupItemTitle: 'Periodikum', groupItemCode: 'periodical' },
          { groupItemTitle: 'Výtisk', groupItemCode: 'periodicalitem' },
          { groupItemTitle: 'Ročník', groupItemCode: 'periodicalvolume' },
          { groupItemTitle: 'Obrázek', groupItemCode: 'picture' },
          { groupItemTitle: 'Hudebniny', groupItemCode: 'sheetmusic' },
          { groupItemTitle: 'Zvukové nahrávky', groupItemCode: 'soundrecording' },
          { groupItemTitle: 'Sound Unit', groupItemCode: 'soundunit' },
          { groupItemTitle: 'Příloha', groupItemCode: 'supplement' },
          { groupItemTitle: 'Nahrávka', groupItemCode: 'track' },
        ]
      }]
    },
    {
      title: 'root.pid',
      inputType: 'text',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: false,
      isAgg: true
    },
    {
      title: 'Titul',
      inputType: 'autocompleter',
      valueType: 'string',
      code: 'root.title',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'root.title',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'root.title.sort',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'Signatura',
      inputType: 'autocompleter',
      valueType: 'string',
      code: 'shelf_locators',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'shelf_locators',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'Název',
      inputType: 'autocompleter',
      valueType: 'string',
      code: 'title.search',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false
    },
    {
      title: 'title.search',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false
    },
    {
      title: 'title.sort',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true
    },
    {
      title: 'titles.search',
      inputType: 'autocompleter',
      valueType: 'string',
      code: '',
      iconLeft: '',
      valueSource: 'dynamic',
      isRange: false,
      isAgg: true,
      isAnalyzed: true,
      supportsWildcards: false
    },
    {
      title: 'track.length',
      inputType: 'number',
      valueType: 'int',
      code: '',
      iconLeft: '',
      valueSource: 'none',
      isRange: true,
      isAgg: false,
    },
  ];

  private languageCache: StructuredDropdownItem[] | null = null;

  constructor(private http: HttpClient) { }

  loadStaticLanguages(): Observable<StructuredDropdownItem[]> {
    if (this.languageCache) {
      return of(this.languageCache);
    }

    return this.http.get<StructuredDropdownItem[]>('assets/languages.json').pipe(
      map(list => {
        const withCode = list
          .filter(item => item.groupItemCode?.trim())
          .sort((a, b) => a.groupItemTitle.localeCompare(b.groupItemTitle, 'cs'));

        const withoutCode = list
          .filter(item => !item.groupItemCode?.trim())
          .sort((a, b) => a.groupItemTitle.localeCompare(b.groupItemTitle, 'cs'));

        return [...withCode, ...withoutCode];
      }),
      tap(sorted => this.languageCache = sorted)
    );
  }

  toLanguageCode(title: string): string {
    if (title == null) return title as any;

    const items = this.languageCache ?? [];
    const hit = items.find(i => i.groupItemTitle === title);

    return (hit && hit.groupItemCode && hit.groupItemCode !== '')
      ? hit.groupItemCode
      : title;
  }


  /** privátní – stejná logika řazení, ať ji nepíšeme 2× */
  private sortRuleDefinitions(defs: RuleDefinition[]): RuleDefinition[] {
    const withCode = defs
      .filter(def => def.code.trim() !== '')
      .sort((a, b) => a.title.localeCompare(b.title, 'cs'));

    const withoutCode = defs
      .filter(def => def.code.trim() === '')
      .sort((a, b) => a.title.localeCompare(b.title, 'cs'));

    return [...withCode, ...withoutCode];
  }

  /** Původní funkce – beze změny, jen volá sorter */
  getRuleKeyDropdownItems(): StructuredDropdownGroup[] {
    const sortedDefs = this.sortRuleDefinitions(this.RULE_DEFINITIONS);

    return [{
      groupItems: sortedDefs.map(def => ({
        groupItemTitle: def.title,
        groupItemCode: def.code,
        iconLeft: def.iconLeft
      }))
    }];
  }

  /**  Vrátí definice pro aggregační dropdown */
  getRuleKeyDropdownItemsAgg(): StructuredDropdownGroup[] {
    const filtered = this.RULE_DEFINITIONS.filter(def =>
      def.isAgg
    );

    const sortedDefs = this.sortRuleDefinitions(filtered);
    return [{
      groupItems: sortedDefs.map(def => ({
        groupItemTitle: def.title,
        groupItemCode: def.code,
        iconLeft: def.iconLeft
      }))
    }];
  }


  /** Vrátí definici dle názvu – využiješ při vykreslení inputu, ukládání atd. */
  getDefinition(title: string): RuleDefinition | undefined {
    return this.RULE_DEFINITIONS.find(def => def.title === title);
  }

  /** Vrátí definici dle kódu – využiješ při vykreslení inputu, ukládání atd. */
  getDefinitionByCode(code: string): RuleDefinition | undefined {
    if (!code || code.trim() === '') return undefined;
    return this.RULE_DEFINITIONS.find(def => def.code === code);
  }

  /** Vrátí (příp. načte) hodnoty pro daný klíč – pro budoucí dropdowny */
  loadValueOptions(codeOrTitle: string): Observable<StructuredDropdownGroup[] | null> {
    const def =
      this.getDefinitionByCode(codeOrTitle) ??
      this.getDefinition(codeOrTitle);

    if (!def) { return of(null); }

    switch (def.valueSource) {
      case 'static':
        if (def.code === 'languages.facet') {
          return this.loadStaticLanguages()
            .pipe(map(items => [{ groupItems: items }]));
        }
        return of(def.staticOptions ?? []);
      default:
        return of(null);
    }
  }


}
