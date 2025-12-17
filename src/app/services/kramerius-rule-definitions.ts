import { RuleDefinition } from "../models/kramerius-query.model";

export const RULE_DEFINITIONS: RuleDefinition[] = [
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'accessibility',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: true,

    staticOptions: [{
      groupItems: [
        { code: 'public', translate: true },
        { code: 'private', translate: true }
      ]
    }]
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'authors.search',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    isAnalyzed: true,
    supportsWildcards: false,
    translate: true
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'authors.facet',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'authors',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'collection.desc',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'toggle',
    valueType: 'boolean',
    code: 'collection_is_standalone',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'contains_licenses',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: false,

    staticOptions: [{
      groupItems: [
        {
          code: "cro_readOnly",
          iconLeft: "",
          translate: false
        },
        {
          code: "dnnto",
          iconLeft: "",
          translate: false
        },
        {

          code: "dnntt",
          iconLeft: "",
          translate: false
        },
        {

          code: "kkp_rml",
          iconLeft: "",
          translate: false
        },
        {

          code: "knav_pracovisteAV",
          iconLeft: "",
          translate: false
        },
        {

          code: "knav_public_contract",
          iconLeft: "",
          translate: false
        },
        {

          code: "knav_ustav_BU",
          iconLeft: "",
          translate: false
        },
        {

          code: "knav_ustav_FLU",
          iconLeft: "",
          translate: false
        },
        {

          code: "mzk_public-contract",
          iconLeft: "",
          translate: false
        },
        {

          code: "mzk_public-muo",
          iconLeft: "",
          translate: false
        },
        {

          code: "not_accessible",
          iconLeft: "",
          translate: false
        },
        {

          code: "only_in_library",
          iconLeft: "",
          translate: false
        },
        {

          code: "onsite",
          iconLeft: "",
          translate: false
        },
        {

          code: "onsite-sheetmusic",
          iconLeft: "",
          translate: false
        },
        {

          code: "paying_users",
          iconLeft: "",
          translate: false
        },
        {

          code: "public",
          iconLeft: "",
          translate: false
        },
        {

          code: "public-muo",
          iconLeft: "",
          translate: false
        },
        {

          code: "svkpk_onsite_digi",
          iconLeft: "",
          translate: false
        },
        {

          code: "svkpk_onsite_kte301",
          iconLeft: "",
          translate: false
        },
        {

          code: "svkpk_public_contract",
          iconLeft: "",
          translate: false
        },
        {

          code: "vse_CIKS",
          iconLeft: "",
          translate: false
        }
      ]
    }]
  },
  {
    inputType: 'toggle',
    valueType: 'boolean',
    code: 'coords.bbox.center, coords.bbox.corner_ne, coords.bbox.corner_sw',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'toggle',
    valueType: 'boolean',
    code: 'coords.bbox.center',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'toggle',
    valueType: 'boolean',
    code: 'coords.bbox.corner_ne',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'toggle',
    valueType: 'boolean',
    code: 'coords.bbox.corner_sw',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'page.number',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'count_page',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'count_track',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'count_monograph_unit',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'count_sound_unit',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'count_issue',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'count_volume',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'count_internal_part',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'date',
    valueType: 'date',
    code: 'created',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'date_range_end.day, date_range_start.day',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'date_range_end.month, date_range_start.month',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'date_range_end.year, date_range_start.year',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'date_range_end.day',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'date_range_end.month',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'date_range_end.year',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'date_range_start.day',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: false

  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'date_range_start.month',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: false

  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'date_range_start.year',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: true,
    translate: false

  },
  {
    inputType: 'date',
    valueType: 'date',
    code: 'date.max, date.min',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'date',
    valueType: 'date',
    code: 'date.max',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'date',
    valueType: 'date',
    code: 'date.min',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: false

  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'date.str',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false

  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'ddt',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'donator',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: true,

    staticOptions: [{
      groupItems: [
        {
          code: "eodopen",
          iconLeft: ""
        },
        {
          code: "ilnorway",
          iconLeft: ""
        },
        {
          code: "norway",
          iconLeft: ""
        },
        {
          code: "npo_mji",
          iconLeft: ""
        },
        {
          code: "null",
          iconLeft: ""
        },
        {
          code: "undefined",
          iconLeft: ""
        }
      ]
    }]
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'ds.img_full.mime',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: true,

    staticOptions: [{
      groupItems: [
        {
          code: "application/epub+zip",
          iconLeft: ""
        },
        {
          code: "application/pdf",
          iconLeft: ""
        },
        {
          code: "image/jp2",
          iconLeft: ""
        },
        {
          code: "image/jpeg",
          iconLeft: ""
        },
        {
          code: "image/png",
          iconLeft: ""
        },
        {
          code: "image/svg+xml",
          iconLeft: ""
        },
        {
          code: "image/vnd.djvu",
          iconLeft: ""
        },
        {
          code: "jpeg",
          iconLeft: ""
        }
      ]
    }]
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'foster_parents.pids',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'toggle',
    valueType: 'boolean',
    code: 'full_indexation_in_progress',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'genres.search',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    isAnalyzed: true,
    supportsWildcards: false,
    translate: true
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'genres.facet',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'geographic_names.search',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    isAnalyzed: true,
    supportsWildcards: false,
    translate: true
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'geographic_names.facet',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'toggle',
    valueType: 'boolean',
    code: 'has_tiles',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'id_barcode',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'id_ccnb',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'id_isbn',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'id_ismn',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'id_issn',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'id_oclc',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'id_other',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'id_sysno',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'id_urnnbn',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'id_uuid',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: true
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'in_collections',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'in_collections.direct',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'date',
    valueType: 'date',
    code: 'indexed',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'indexer_version',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'issue.type.code',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: true,
    staticOptions: [{
      groupItems: [
        {
          code: "afternoon",
          iconLeft: ""
        },
        {
          code: "corrected",
          iconLeft: ""
        },
        {
          code: "evening",
          iconLeft: ""
        },
        {
          code: "morning",
          iconLeft: ""
        },
        {
          code: "normal",
          iconLeft: ""
        },
        {
          code: "sequence_1",
          iconLeft: ""
        },
        {
          code: "sequence_2",
          iconLeft: ""
        },
        {
          code: "sequence_3",
          iconLeft: ""
        },
        {
          code: "supplement",
          iconLeft: ""
        }
      ]
    }]
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'issue.type.sort',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'keywords.search',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    isAnalyzed: true,
    supportsWildcards: false,
    translate: true
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'keywords.facet',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'languages.facet',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'level',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'licenses',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: false,
    staticOptions: [{
      groupItems: [
        {
          code: "covid",
          iconLeft: ""
        },
        {
          code: "cro_readOnly",
          iconLeft: ""
        },
        {
          code: "dnnto",
          iconLeft: ""
        },
        {
          code: "dnntt",
          iconLeft: ""
        },
        {
          code: "kkp_rml",
          iconLeft: ""
        },
        {
          code: "kkp_vcm",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_hmnm_zre",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_kkvhb_hbg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mkji_jig001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mkpe_peg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mktr_trg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mkzr_zrg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mrmb_tre302",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mvji_jie301",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mvtr",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirky_mza",
          iconLeft: ""
        },
        {
          code: "knav_pracovisteAV",
          iconLeft: ""
        },
        {
          code: "knav_public_contract",
          iconLeft: ""
        },
        {
          code: "knav_ustav_BU",
          iconLeft: ""
        },
        {
          code: "knav_ustav_FLU",
          iconLeft: ""
        },
        {
          code: "knihovnauk_muzeumul",
          iconLeft: ""
        },
        {
          code: "license",
          iconLeft: ""
        },
        {
          code: "MLP_licence_for_e-book",
          iconLeft: ""
        },
        {
          code: "mzk_public-contract",
          iconLeft: ""
        },
        {
          code: "mzk_public-muo",
          iconLeft: ""
        },
        {
          code: "not_accessible",
          iconLeft: ""
        },
        {
          code: "only_in_library",
          iconLeft: ""
        },
        {
          code: "onsite",
          iconLeft: ""
        },
        {
          code: "onsite-sheetmusic",
          iconLeft: ""
        },
        {
          code: "orphan",
          iconLeft: ""
        },
        {
          code: "paying_users",
          iconLeft: ""
        },
        {
          code: "public",
          iconLeft: ""
        },
        {
          code: "public-muo",
          iconLeft: ""
        },
        {
          code: "snk_limited_access",
          iconLeft: ""
        },
        {
          code: "snk_only_in_archive",
          iconLeft: ""
        },
        {
          code: "svkkl_mkkolin",
          iconLeft: ""
        },
        {
          code: "svkpk_onsite_digi",
          iconLeft: ""
        },
        {
          code: "svkpk_onsite_kte301",
          iconLeft: ""
        },
        {
          code: "svkpk_public_contract",
          iconLeft: ""
        },
        {
          code: "undefined",
          iconLeft: ""
        },
        {
          code: "vse_CIKS",
          iconLeft: ""
        }
      ]
    }]
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'licenses_of_ancestors',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: false,
    staticOptions: [{
      groupItems: [
        {
          code: "covid",
          iconLeft: ""
        },
        {
          code: "cro_readOnly",
          iconLeft: ""
        },
        {
          code: "dnnto",
          iconLeft: ""
        },
        {
          code: "dnntt",
          iconLeft: ""
        },
        {
          code: "kkp_rml",
          iconLeft: ""
        },
        {
          code: "kkp_vcm",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_hmnm_zre",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_kkvhb_hbg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mkji_jig001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mkpe_peg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mktr_trg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mkzr_zrg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mrmb_tre302",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mvji_jie301",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirky_mza",
          iconLeft: ""
        },
        {
          code: "knav_pracovisteAV",
          iconLeft: ""
        },
        {
          code: "knav_public_contract",
          iconLeft: ""
        },
        {
          code: "knav_ustav_BU",
          iconLeft: ""
        },
        {
          code: "knav_ustav_FLU",
          iconLeft: ""
        },
        {
          code: "knihovnauk_muzeumul",
          iconLeft: ""
        },
        {
          code: "license",
          iconLeft: ""
        },
        {
          code: "limited_access",
          iconLeft: ""
        },
        {
          code: "MLP_licence_for_e-book",
          iconLeft: ""
        },
        {
          code: "mzk_public-contract",
          iconLeft: ""
        },
        {
          code: "mzk_public-muo",
          iconLeft: ""
        },
        {
          code: "only_in_library",
          iconLeft: ""
        },
        {
          code: "onsite",
          iconLeft: ""
        },
        {
          code: "onsite-sheetmusic",
          iconLeft: ""
        },
        {
          code: "orphan",
          iconLeft: ""
        },
        {
          code: "paying_users",
          iconLeft: ""
        },
        {
          code: "public",
          iconLeft: ""
        },
        {
          code: "public-muo",
          iconLeft: ""
        },
        {
          code: "snk_limited_access",
          iconLeft: ""
        },
        {
          code: "snk_only_in_archive",
          iconLeft: ""
        },
        {
          code: "svkkl_mkkolin",
          iconLeft: ""
        },
        {
          code: "svkpk_onsite_digi",
          iconLeft: ""
        },
        {
          code: "svkpk_onsite_kte301",
          iconLeft: ""
        },
        {
          code: "svkpk_public_contract",
          iconLeft: ""
        },
        {
          code: "undefined",
          iconLeft: ""
        },
        {
          code: "vse_CIKS",
          iconLeft: ""
        }
      ]
    }]
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'licenses.facet',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: true,
    staticOptions: [{
      groupItems: [
        {
          code: "dnnto",
          iconLeft: ""
        },
        {
          code: "dnntt",
          iconLeft: ""
        },
        {
          code: "kkp_rml",
          iconLeft: ""
        },
        {
          code: "kkp_vcm",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_hmnm_zre",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_kkvhb_hbg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mkji_jig001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mkpe_peg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mktr_trg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mkzr_zrg001",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mrmb_tre302",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mvji_jie301",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirka_mvtr",
          iconLeft: ""
        },
        {
          code: "kkvhb_sbirky_mza",
          iconLeft: ""
        },
        {
          code: "knav_pracovisteAV",
          iconLeft: ""
        },
        {
          code: "knav_public_contract",
          iconLeft: ""
        },
        {
          code: "knav_ustav_BU",
          iconLeft: ""
        },
        {
          code: "knav_ustav_FLU",
          iconLeft: ""
        },
        {
          code: "knihovnauk_muzeumul",
          iconLeft: ""
        },
        {
          code: "MLP_licence_for_e-book",
          iconLeft: ""
        },
        {
          code: "mzk_public-contract",
          iconLeft: ""
        },
        {
          code: "mzk_public-muo",
          iconLeft: ""
        },
        {
          code: "not_accessible",
          iconLeft: ""
        },
        {
          code: "only_in_library",
          iconLeft: ""
        },
        {
          code: "onsite",
          iconLeft: ""
        },
        {
          code: "onsite-sheetmusic",
          iconLeft: ""
        },
        {
          code: "orphan",
          iconLeft: ""
        },
        {
          code: "paying_users",
          iconLeft: ""
        },
        {
          code: "public",
          iconLeft: ""
        },
        {
          code: "snk_limited_access",
          iconLeft: ""
        },
        {
          code: "snk_only_in_archive",
          iconLeft: ""
        },
        {
          code: "svkkl_mkkolin",
          iconLeft: ""
        },
        {
          code: "undefined",
          iconLeft: ""
        },
        {
          code: "vse_CIKS",
          iconLeft: ""
        }
      ]
    }]
  },

  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'mdt',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'model',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: true,
    staticOptions: [{
      groupItems: [
        {
          code: "archive",
          iconLeft: "",
          translate: true
        },
        {
          code: "article",
          iconLeft: "",
          translate: true
        },
        {
          code: "clippingsvolume",
          iconLeft: "",
          translate: true
        },
        {
          code: "collection",
          iconLeft: "",
          translate: true
        },
        {
          code: "convolute",
          iconLeft: "",
          translate: true
        },
        {
          code: "graphic",
          iconLeft: "",
          translate: true
        },
        {
          code: "chapter",
          iconLeft: "",
          translate: true
        },
        {
          code: "internalpart",
          iconLeft: "",
          translate: true
        },
        {
          code: "manuscript",
          iconLeft: "",
          translate: true
        },
        {
          code: "map",
          iconLeft: "",
          translate: true
        },
        {
          code: "monograph",
          iconLeft: "",
          translate: true
        },
        {
          code: "monographunit",
          iconLeft: "",
          translate: true
        },
        {
          code: "museumExhibit",
          iconLeft: "",
          translate: true
        },
        {
          code: "ndkchapter",
          iconLeft: "",
          translate: true
        },
        {
          code: "page",
          iconLeft: "",
          translate: true
        },
        {
          code: "periodical",
          iconLeft: "",
          translate: true
        },
        {
          code: "periodicalitem",
          iconLeft: "",
          translate: true
        },
        {
          code: "periodicalvolume",
          iconLeft: "",
          translate: true
        },
        {
          code: "picture",
          iconLeft: "",
          translate: true
        },
        {
          code: "sheetmusic",
          iconLeft: "",
          translate: true
        },
        {
          code: "soundrecording",
          iconLeft: "",
          translate: true
        },
        {
          code: "soundunit",
          iconLeft: "",
          translate: true
        },
        {
          code: "supplement",
          iconLeft: "",
          translate: true
        },
        {
          code: "track",
          iconLeft: "",
          translate: true
        }
      ]
    }]
  },
  {
    inputType: 'date',
    valueType: 'date',
    code: 'modified',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'own_model_path',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'own_parent.model',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: false,
    staticOptions: [{
      groupItems: [
        {
          code: "archive",
          iconLeft: "",
          translate: true
        },
        {
          code: "article",
          iconLeft: "",
          translate: true
        },
        {
          code: "clippingsvolume",
          iconLeft: "",
          translate: true
        },
        {
          code: "convolute",
          iconLeft: "",
          translate: true
        },
        {
          code: "graphic",
          iconLeft: "",
          translate: true
        },
        {
          code: "manuscript",
          iconLeft: "",
          translate: true
        },
        {
          code: "map",
          iconLeft: "",
          translate: true
        },
        {
          code: "monograph",
          iconLeft: "",
          translate: true
        },
        {
          code: "monographunit",
          iconLeft: "",
          translate: true
        },
        {
          code: "museumExhibit",
          iconLeft: "",
          translate: true
        },
        {
          code: "ndkeperiodical",
          iconLeft: "",
          translate: true
        },
        {
          code: "periodical",
          iconLeft: "",
          translate: true
        },
        {
          code: "periodicalitem",
          iconLeft: "",
          translate: true
        },
        {
          code: "periodicalvolume",
          iconLeft: "",
          translate: true
        },
        {
          code: "picture",
          iconLeft: "",
          translate: true
        },
        {
          code: "sheetmusic",
          iconLeft: "",
          translate: true
        },
        {
          code: "soundrecording",
          iconLeft: "",
          translate: true
        },
        {
          code: "soundunit",
          iconLeft: "",
          translate: true
        },
        {
          code: "supplement",
          iconLeft: "",
          translate: true
        }
      ]
    }]
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'own_parent.pid',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'own_parent.title',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'own_pid_path',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'page.index',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'page.number',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'page.placement',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: true,

    staticOptions: [{
      groupItems: [
        {
          code: "left",
          iconLeft: "",
          translate: true
        },
        {
          code: "right",
          iconLeft: "",
          translate: true
        },
        {
          code: "single",
          iconLeft: "",
          translate: true
        }
      ]
    }]
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'page.type',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: true,

    staticOptions: [{
      groupItems: [
        {
          code: "abstract",
          iconLeft: ""
        },
        {
          code: "advertisement",
          iconLeft: ""
        },
        {
          code: "Advertisement",
          iconLeft: ""
        },
        {
          code: "anotation",
          iconLeft: ""
        },
        {
          code: "appendix",
          iconLeft: ""
        },
        {
          code: "Appendix",
          iconLeft: ""
        },
        {
          code: "backCover",
          iconLeft: ""
        },
        {
          code: "BackCover",
          iconLeft: ""
        },
        {
          code: "backEndpaper",
          iconLeft: ""
        },
        {
          code: "backEndPaper",
          iconLeft: ""
        },
        {
          code: "BackEndpaper",
          iconLeft: ""
        },
        {
          code: "BackEndPaper",
          iconLeft: ""
        },
        {
          code: "backEndSheet",
          iconLeft: ""
        },
        {
          code: "BackEndSheet",
          iconLeft: ""
        },
        {
          code: "backJacket",
          iconLeft: ""
        },
        {
          code: "bibliographicalPortrait",
          iconLeft: ""
        },
        {
          code: "BibliographicalPortrait",
          iconLeft: ""
        },
        {
          code: "bibliography",
          iconLeft: ""
        },
        {
          code: "Bibliography",
          iconLeft: ""
        },
        {
          code: "blank",
          iconLeft: ""
        },
        {
          code: "Blank",
          iconLeft: ""
        },
        {
          code: "booklet",
          iconLeft: ""
        },
        {
          code: "calibrationTable",
          iconLeft: ""
        },
        {
          code: "case",
          iconLeft: ""
        },
        {
          code: "colophon",
          iconLeft: ""
        },
        {
          code: "cover",
          iconLeft: ""
        },
        {
          code: "Cover",
          iconLeft: ""
        },
        {
          code: "CustomInclude",
          iconLeft: ""
        },
        {
          code: "dedication",
          iconLeft: ""
        },
        {
          code: "Dedication",
          iconLeft: ""
        },
        {
          code: "edge",
          iconLeft: ""
        },
        {
          code: "Edge",
          iconLeft: ""
        },
        {
          code: "editorial",
          iconLeft: ""
        },
        {
          code: "errata",
          iconLeft: ""
        },
        {
          code: "Errata",
          iconLeft: ""
        },
        {
          code: "flyLeaf",
          iconLeft: ""
        },
        {
          code: "Flyleaf",
          iconLeft: ""
        },
        {
          code: "FlyLeaf",
          iconLeft: ""
        },
        {
          code: "ForeWord",
          iconLeft: ""
        },
        {
          code: "fragmentsOfBookbinding",
          iconLeft: ""
        },
        {
          code: "frontcover",
          iconLeft: ""
        },
        {
          code: "frontCover",
          iconLeft: ""
        },
        {
          code: "FrontCover",
          iconLeft: ""
        },
        {
          code: "frontEndpaper",
          iconLeft: ""
        },
        {
          code: "frontEndPaper",
          iconLeft: ""
        },
        {
          code: "FrontEndpaper",
          iconLeft: ""
        },
        {
          code: "FrontEndPaper",
          iconLeft: ""
        },
        {
          code: "frontEndSheet",
          iconLeft: ""
        },
        {
          code: "FrontEndSheet",
          iconLeft: ""
        },
        {
          code: "frontispiece",
          iconLeft: ""
        },
        {
          code: "Frontispiece",
          iconLeft: ""
        },
        {
          code: "frontJacket",
          iconLeft: ""
        },
        {
          code: "FrontJacket",
          iconLeft: ""
        },
        {
          code: "FrontPage",
          iconLeft: ""
        },
        {
          code: "Hrbet",
          iconLeft: ""
        },
        {
          code: "illustration",
          iconLeft: ""
        },
        {
          code: "Illustration",
          iconLeft: ""
        },
        {
          code: "imgDisc",
          iconLeft: ""
        },
        {
          code: "impressum",
          iconLeft: ""
        },
        {
          code: "Impressum",
          iconLeft: ""
        },
        {
          code: "imprimatur",
          iconLeft: ""
        },
        {
          code: "Imprimatur",
          iconLeft: ""
        },
        {
          code: "index",
          iconLeft: ""
        },
        {
          code: "Index",
          iconLeft: ""
        },
        {
          code: "interview",
          iconLeft: ""
        },
        {
          code: "introduction",
          iconLeft: ""
        },
        {
          code: "Introduction",
          iconLeft: ""
        },
        {
          code: "jacket",
          iconLeft: ""
        },
        {
          code: "Jacket",
          iconLeft: ""
        },
        {
          code: "listOfIllustrations",
          iconLeft: ""
        },
        {
          code: "ListOfIllustrations",
          iconLeft: ""
        },
        {
          code: "listOfMaps",
          iconLeft: ""
        },
        {
          code: "ListOfMaps",
          iconLeft: ""
        },
        {
          code: "listOfSupplements",
          iconLeft: ""
        },
        {
          code: "listOfTables",
          iconLeft: ""
        },
        {
          code: "ListOfTables",
          iconLeft: ""
        },
        {
          code: "manuscriptNotes",
          iconLeft: ""
        },
        {
          code: "map",
          iconLeft: ""
        },
        {
          code: "Map",
          iconLeft: ""
        },
        {
          code: "news",
          iconLeft: ""
        },
        {
          code: "NEZNAMY",
          iconLeft: ""
        },
        {
          code: "normalpage",
          iconLeft: ""
        },
        {
          code: "normalPage",
          iconLeft: ""
        },
        {
          code: "NormalPage",
          iconLeft: ""
        },
        {
          code: "obituary",
          iconLeft: ""
        },
        {
          code: "Prední prídeští",
          iconLeft: ""
        },
        {
          code: "Prední strana desek",
          iconLeft: ""
        },
        {
          code: "preface",
          iconLeft: ""
        },
        {
          code: "Preface",
          iconLeft: ""
        },
        {
          code: "Rejstrík",
          iconLeft: ""
        },
        {
          code: "review",
          iconLeft: ""
        },
        {
          code: "sheetmusic",
          iconLeft: ""
        },
        {
          code: "sheetMusic",
          iconLeft: ""
        },
        {
          code: "Sheetmusic",
          iconLeft: ""
        },
        {
          code: "spine",
          iconLeft: ""
        },
        {
          code: "Spine",
          iconLeft: ""
        },
        {
          code: "supplement",
          iconLeft: ""
        },
        {
          code: "table",
          iconLeft: ""
        },
        {
          code: "Table",
          iconLeft: ""
        },
        {
          code: "tableofcontents",
          iconLeft: ""
        },
        {
          code: "tableOfContents",
          iconLeft: ""
        },
        {
          code: "TableOfContents",
          iconLeft: ""
        },
        {
          code: "titlepage",
          iconLeft: ""
        },
        {
          code: "titlePage",
          iconLeft: ""
        },
        {
          code: "TitlePage",
          iconLeft: ""
        },
        {
          code: "Zadní prídeští",
          iconLeft: ""
        }
      ]
    }]
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'part.name',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'part.name',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'part.number.sort',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'part.number.str',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'physical_locations.facet',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: true,

    staticOptions: [{
      groupItems: [
        {
          code: " ABB059",
          iconLeft: ""
        },
        {
          code: "000122229",
          iconLeft: ""
        },
        {
          code: "43ACC_ABK",
          iconLeft: ""
        },
        {
          code: "43ACC_AKW",
          iconLeft: ""
        },
        {
          code: "43ACC_BFW",
          iconLeft: ""
        },
        {
          code: "43ACC_BMA",
          iconLeft: ""
        },
        {
          code: "43ACC_DBGK",
          iconLeft: ""
        },
        {
          code: "43ACC_DBSBG",
          iconLeft: ""
        },
        {
          code: "43ACC_DLI",
          iconLeft: ""
        },
        {
          code: "43ACC_DSP",
          iconLeft: ""
        },
        {
          code: "43ACC_DUK",
          iconLeft: ""
        },
        {
          code: "43ACC_DWEW",
          iconLeft: ""
        },
        {
          code: "43ACC_FHB",
          iconLeft: ""
        },
        {
          code: "43ACC_KLK",
          iconLeft: ""
        },
        {
          code: "43ACC_LKL",
          iconLeft: ""
        },
        {
          code: "43ACC_MCAB",
          iconLeft: ""
        },
        {
          code: "43ACC_MUL",
          iconLeft: ""
        },
        {
          code: "43ACC_MUW",
          iconLeft: ""
        },
        {
          code: "43ACC_OEAW",
          iconLeft: ""
        },
        {
          code: "43ACC_OEMA",
          iconLeft: ""
        },
        {
          code: "43ACC_OGB",
          iconLeft: ""
        },
        {
          code: "43ACC_OMFV",
          iconLeft: ""
        },
        {
          code: "43ACC_ONB",
          iconLeft: ""
        },
        {
          code: "43ACC_OOELB",
          iconLeft: ""
        },
        {
          code: "43ACC_PARL",
          iconLeft: ""
        },
        {
          code: "43ACC_SAD",
          iconLeft: ""
        },
        {
          code: "43ACC_SFP",
          iconLeft: ""
        },
        {
          code: "43ACC_SLA",
          iconLeft: ""
        },
        {
          code: "43ACC_SMS",
          iconLeft: ""
        },
        {
          code: "43ACC_STFTHLGKR_BIB",
          iconLeft: ""
        },
        {
          code: "43ACC_TUG",
          iconLeft: ""
        },
        {
          code: "43ACC_TUW",
          iconLeft: ""
        },
        {
          code: "43ACC_UBAW",
          iconLeft: ""
        },
        {
          code: "43ACC_UBBW",
          iconLeft: ""
        },
        {
          code: "43ACC_UBG",
          iconLeft: ""
        },
        {
          code: "43ACC_UBI",
          iconLeft: ""
        },
        {
          code: "43ACC_UBK",
          iconLeft: ""
        },
        {
          code: "43ACC_UBL",
          iconLeft: ""
        },
        {
          code: "43ACC_UBMS",
          iconLeft: ""
        },
        {
          code: "43ACC_UBMW",
          iconLeft: ""
        },
        {
          code: "43ACC_UBS",
          iconLeft: ""
        },
        {
          code: "43ACC_UBW",
          iconLeft: ""
        },
        {
          code: "43ACC_VBK",
          iconLeft: ""
        },
        {
          code: "43ACC_VUW",
          iconLeft: ""
        },
        {
          code: "43ACC_WIENB",
          iconLeft: ""
        },
        {
          code: "43ACC_WUW",
          iconLeft: ""
        },
        {
          code: "ABA 007",
          iconLeft: ""
        },
        {
          code: "ABA000",
          iconLeft: ""
        },
        {
          code: "ABA001",
          iconLeft: ""
        },
        {
          code: "ABA001 ",
          iconLeft: ""
        },
        {
          code: "ABA003",
          iconLeft: ""
        },
        {
          code: "ABA004",
          iconLeft: ""
        },
        {
          code: "ABA0047",
          iconLeft: ""
        },
        {
          code: "ABA006",
          iconLeft: ""
        },
        {
          code: "ABA007",
          iconLeft: ""
        },
        {
          code: "ABA008",
          iconLeft: ""
        },
        {
          code: "ABA009",
          iconLeft: ""
        },
        {
          code: "ABA010",
          iconLeft: ""
        },
        {
          code: "ABA011",
          iconLeft: ""
        },
        {
          code: "ABA012",
          iconLeft: ""
        },
        {
          code: "ABA013",
          iconLeft: ""
        },
        {
          code: "ABA07",
          iconLeft: ""
        },
        {
          code: "ABA100",
          iconLeft: ""
        },
        {
          code: "ABAO13",
          iconLeft: ""
        },
        {
          code: "ABB002",
          iconLeft: ""
        },
        {
          code: "ABB005",
          iconLeft: ""
        },
        {
          code: "ABB015",
          iconLeft: ""
        },
        {
          code: "ABB018",
          iconLeft: ""
        },
        {
          code: "ABB019",
          iconLeft: ""
        },
        {
          code: "ABB030",
          iconLeft: ""
        },
        {
          code: "ABB036",
          iconLeft: ""
        },
        {
          code: "ABB045",
          iconLeft: ""
        },
        {
          code: "ABB048",
          iconLeft: ""
        },
        {
          code: "ABB051",
          iconLeft: ""
        },
        {
          code: "ABB059",
          iconLeft: ""
        },
        {
          code: "ABB060",
          iconLeft: ""
        },
        {
          code: "ABB083",
          iconLeft: ""
        },
        {
          code: "ABB085",
          iconLeft: ""
        },
        {
          code: "ABC013",
          iconLeft: ""
        },
        {
          code: "ABC039",
          iconLeft: ""
        },
        {
          code: "ABC135",
          iconLeft: ""
        },
        {
          code: "ABD001",
          iconLeft: ""
        },
        {
          code: "ABD005",
          iconLeft: ""
        },
        {
          code: "ABD006",
          iconLeft: ""
        },
        {
          code: "ABD020",
          iconLeft: ""
        },
        {
          code: "ABD025",
          iconLeft: ""
        },
        {
          code: "ABD027",
          iconLeft: ""
        },
        {
          code: "ABD064",
          iconLeft: ""
        },
        {
          code: "ABD065",
          iconLeft: ""
        },
        {
          code: "ABD103",
          iconLeft: ""
        },
        {
          code: "ABD107",
          iconLeft: ""
        },
        {
          code: "ABD113",
          iconLeft: ""
        },
        {
          code: "ABD186",
          iconLeft: ""
        },
        {
          code: "ABE 301",
          iconLeft: ""
        },
        {
          code: "ABE 459",
          iconLeft: ""
        },
        {
          code: "ABE01",
          iconLeft: ""
        },
        {
          code: "ABE045",
          iconLeft: ""
        },
        {
          code: "ABE050",
          iconLeft: ""
        },
        {
          code: "ABE135",
          iconLeft: ""
        },
        {
          code: "ABE190",
          iconLeft: ""
        },
        {
          code: "ABE301",
          iconLeft: ""
        },
        {
          code: "ABE304",
          iconLeft: ""
        },
        {
          code: "ABE308",
          iconLeft: ""
        },
        {
          code: "ABE309",
          iconLeft: ""
        },
        {
          code: "ABE310",
          iconLeft: ""
        },
        {
          code: "ABE311",
          iconLeft: ""
        },
        {
          code: "ABE315",
          iconLeft: ""
        },
        {
          code: "ABE320",
          iconLeft: ""
        },
        {
          code: "ABE323",
          iconLeft: ""
        },
        {
          code: "ABE324",
          iconLeft: ""
        },
        {
          code: "ABE336",
          iconLeft: ""
        },
        {
          code: "ABE343",
          iconLeft: ""
        },
        {
          code: "ABE367",
          iconLeft: ""
        },
        {
          code: "ABE400",
          iconLeft: ""
        },
        {
          code: "ABE448",
          iconLeft: ""
        },
        {
          code: "ABE459",
          iconLeft: ""
        },
        {
          code: "ABE461",
          iconLeft: ""
        },
        {
          code: "ABG 001",
          iconLeft: ""
        },
        {
          code: "ABG001",
          iconLeft: ""
        },
        {
          code: "Akadémia umení v Banskej Bystrici",
          iconLeft: ""
        },
        {
          code: "B",
          iconLeft: ""
        },
        {
          code: "BA013",
          iconLeft: ""
        },
        {
          code: "BAO001",
          iconLeft: ""
        },
        {
          code: "BEE001",
          iconLeft: ""
        },
        {
          code: "BEG001",
          iconLeft: ""
        },
        {
          code: "BEO801",
          iconLeft: ""
        },
        {
          code: "BK",
          iconLeft: ""
        },
        {
          code: "BKG001",
          iconLeft: ""
        },
        {
          code: "BKG502",
          iconLeft: ""
        },
        {
          code: "BNE301",
          iconLeft: ""
        },
        {
          code: "BNG001",
          iconLeft: ""
        },
        {
          code: "BNG501",
          iconLeft: ""
        },
        {
          code: "BOA001",
          iconLeft: ""
        },
        {
          code: "BOA002",
          iconLeft: ""
        },
        {
          code: "BOA003",
          iconLeft: ""
        },
        {
          code: "BOB007",
          iconLeft: ""
        },
        {
          code: "BOD001",
          iconLeft: ""
        },
        {
          code: "BOD0022",
          iconLeft: ""
        },
        {
          code: "BOD006",
          iconLeft: ""
        },
        {
          code: "BOD010",
          iconLeft: ""
        },
        {
          code: "BOD022",
          iconLeft: ""
        },
        {
          code: "BOE001",
          iconLeft: ""
        },
        {
          code: "BOE016",
          iconLeft: ""
        },
        {
          code: "BOE303",
          iconLeft: ""
        },
        {
          code: "BOE310",
          iconLeft: ""
        },
        {
          code: "BOE801",
          iconLeft: ""
        },
        {
          code: "BOE802",
          iconLeft: ""
        },
        {
          code: "BOE950",
          iconLeft: ""
        },
        {
          code: "BOG001",
          iconLeft: ""
        },
        {
          code: "BRG503",
          iconLeft: ""
        },
        {
          code: "BVE301",
          iconLeft: ""
        },
        {
          code: "CBA001",
          iconLeft: ""
        },
        {
          code: "CBD007",
          iconLeft: ""
        },
        {
          code: "CBE301",
          iconLeft: ""
        },
        {
          code: "CBE303",
          iconLeft: ""
        },
        {
          code: "CLE301",
          iconLeft: ""
        },
        {
          code: "CLG001",
          iconLeft: ""
        },
        {
          code: "CRG001",
          iconLeft: ""
        },
        {
          code: "CVE001",
          iconLeft: ""
        },
        {
          code: "CVG001",
          iconLeft: ""
        },
        {
          code: "CZ-CbJVK",
          iconLeft: ""
        },
        {
          code: "CZ-PlERL",
          iconLeft: ""
        },
        {
          code: "Československo",
          iconLeft: ""
        },
        {
          code: "DCG302",
          iconLeft: ""
        },
        {
          code: "DCG501",
          iconLeft: ""
        },
        {
          code: "DCG503",
          iconLeft: ""
        },
        {
          code: "etravel",
          iconLeft: ""
        },
        {
          code: "FMG502",
          iconLeft: ""
        },
        {
          code: "FMG504",
          iconLeft: ""
        },
        {
          code: "ger",
          iconLeft: ""
        },
        {
          code: "HBE301",
          iconLeft: ""
        },
        {
          code: "HBE304",
          iconLeft: ""
        },
        {
          code: "hbg001",
          iconLeft: ""
        },
        {
          code: "HBG001",
          iconLeft: ""
        },
        {
          code: "HBG003",
          iconLeft: ""
        },
        {
          code: "HKA001",
          iconLeft: ""
        },
        {
          code: "HKA001/1982",
          iconLeft: ""
        },
        {
          code: "HKA001/2003",
          iconLeft: ""
        },
        {
          code: "HKa01",
          iconLeft: ""
        },
        {
          code: "HKE302",
          iconLeft: ""
        },
        {
          code: "HKG001",
          iconLeft: ""
        },
        {
          code: "HOE801",
          iconLeft: ""
        },
        {
          code: "HOE802",
          iconLeft: ""
        },
        {
          code: "CHE302",
          iconLeft: ""
        },
        {
          code: "CHE702",
          iconLeft: ""
        },
        {
          code: "CHE801",
          iconLeft: ""
        },
        {
          code: "CHG001",
          iconLeft: ""
        },
        {
          code: "I-500 963/1993",
          iconLeft: ""
        },
        {
          code: "Ingolstadt",
          iconLeft: ""
        },
        {
          code: "JCE301",
          iconLeft: ""
        },
        {
          code: "JCE301/1922",
          iconLeft: ""
        },
        {
          code: "JCG001",
          iconLeft: ""
        },
        {
          code: "JCG502",
          iconLeft: ""
        },
        {
          code: "JHE002",
          iconLeft: ""
        },
        {
          code: "JHE301",
          iconLeft: ""
        },
        {
          code: "JHG001",
          iconLeft: ""
        },
        {
          code: "JHG502",
          iconLeft: ""
        },
        {
          code: "JID501",
          iconLeft: ""
        },
        {
          code: "JIE301",
          iconLeft: ""
        },
        {
          code: "JIE303",
          iconLeft: ""
        },
        {
          code: "JIE801",
          iconLeft: ""
        },
        {
          code: "JIG001",
          iconLeft: ""
        },
        {
          code: "JIG502",
          iconLeft: ""
        },
        {
          code: "JIG503",
          iconLeft: ""
        },
        {
          code: "JNG001",
          iconLeft: ""
        },
        {
          code: "KAG501",
          iconLeft: ""
        },
        {
          code: "KAG503",
          iconLeft: ""
        },
        {
          code: "KHE303",
          iconLeft: ""
        },
        {
          code: "KHE304",
          iconLeft: ""
        },
        {
          code: "KHG001",
          iconLeft: ""
        },
        {
          code: "KIS3GMS",
          iconLeft: ""
        },
        {
          code: "KLE301",
          iconLeft: ""
        },
        {
          code: "KLG001",
          iconLeft: ""
        },
        {
          code: "KLG002",
          iconLeft: ""
        },
        {
          code: "KME301",
          iconLeft: ""
        },
        {
          code: "KME302",
          iconLeft: ""
        },
        {
          code: "KME450",
          iconLeft: ""
        },
        {
          code: "KMG502",
          iconLeft: ""
        },
        {
          code: "KOE301",
          iconLeft: ""
        },
        {
          code: "KOE801",
          iconLeft: ""
        },
        {
          code: "KOG001",
          iconLeft: ""
        },
        {
          code: "KTE301",
          iconLeft: ""
        },
        {
          code: "KTG001",
          iconLeft: ""
        },
        {
          code: "KTG501",
          iconLeft: ""
        },
        {
          code: "KTG503",
          iconLeft: ""
        },
        {
          code: "KVE303",
          iconLeft: ""
        },
        {
          code: "KVG001",
          iconLeft: ""
        },
        {
          code: "KVG501",
          iconLeft: ""
        },
        {
          code: "LIA001",
          iconLeft: ""
        },
        {
          code: "LID001",
          iconLeft: ""
        },
        {
          code: "Lidická - Regionální oddělení",
          iconLeft: ""
        },
        {
          code: "LIE303",
          iconLeft: ""
        },
        {
          code: "LIE304",
          iconLeft: ""
        },
        {
          code: "LNE301",
          iconLeft: ""
        },
        {
          code: "LNG001",
          iconLeft: ""
        },
        {
          code: "LNG501",
          iconLeft: ""
        },
        {
          code: "MB",
          iconLeft: ""
        },
        {
          code: "MBE301",
          iconLeft: ""
        },
        {
          code: "MBG001",
          iconLeft: ""
        },
        {
          code: "MEE301",
          iconLeft: ""
        },
        {
          code: "MEG502",
          iconLeft: ""
        },
        {
          code: "MOE002",
          iconLeft: ""
        },
        {
          code: "MOG001",
          iconLeft: ""
        },
        {
          code: "MOG501",
          iconLeft: ""
        },
        {
          code: "MT001",
          iconLeft: ""
        },
        {
          code: "MT01",
          iconLeft: ""
        },
        {
          code: "N",
          iconLeft: ""
        },
        {
          code: "NAE502",
          iconLeft: ""
        },
        {
          code: "NAE802",
          iconLeft: ""
        },
        {
          code: "NAG001",
          iconLeft: ""
        },
        {
          code: "NAG502",
          iconLeft: ""
        },
        {
          code: "NAG950",
          iconLeft: ""
        },
        {
          code: "National Library of Sweden",
          iconLeft: ""
        },
        {
          code: "NBE801",
          iconLeft: ""
        },
        {
          code: "NBG001",
          iconLeft: ""
        },
        {
          code: "NBG501",
          iconLeft: ""
        },
        {
          code: "NJG502",
          iconLeft: ""
        },
        {
          code: "NJG505",
          iconLeft: ""
        },
        {
          code: "OLa001",
          iconLeft: ""
        },
        {
          code: "OLA001",
          iconLeft: ""
        },
        {
          code: "OLE303",
          iconLeft: ""
        },
        {
          code: "OLE304",
          iconLeft: ""
        },
        {
          code: "OLG001",
          iconLeft: ""
        },
        {
          code: "OPD001",
          iconLeft: ""
        },
        {
          code: "OPE301",
          iconLeft: ""
        },
        {
          code: "OPG001",
          iconLeft: ""
        },
        {
          code: "OPG502",
          iconLeft: ""
        },
        {
          code: "origin",
          iconLeft: ""
        },
        {
          code: "OSA001",
          iconLeft: ""
        },
        {
          code: "OSD001",
          iconLeft: ""
        },
        {
          code: "OSE305",
          iconLeft: ""
        },
        {
          code: "OSG002",
          iconLeft: ""
        },
        {
          code: "PAD001",
          iconLeft: ""
        },
        {
          code: "PAE301",
          iconLeft: ""
        },
        {
          code: "PAE303",
          iconLeft: ""
        },
        {
          code: "PAG001",
          iconLeft: ""
        },
        {
          code: "PBE302",
          iconLeft: ""
        },
        {
          code: "PBG001",
          iconLeft: ""
        },
        {
          code: "PBG501",
          iconLeft: ""
        },
        {
          code: "PEE301",
          iconLeft: ""
        },
        {
          code: "PEG001",
          iconLeft: ""
        },
        {
          code: "PEG501",
          iconLeft: ""
        },
        {
          code: "PEG502",
          iconLeft: ""
        },
        {
          code: "PNA001",
          iconLeft: ""
        },
        {
          code: "PND002",
          iconLeft: ""
        },
        {
          code: "PNE303",
          iconLeft: ""
        },
        {
          code: "PNE305",
          iconLeft: ""
        },
        {
          code: "PNG001",
          iconLeft: ""
        },
        {
          code: "PRG001",
          iconLeft: ""
        },
        {
          code: "PTG001",
          iconLeft: ""
        },
        {
          code: "PVG001",
          iconLeft: ""
        },
        {
          code: "RKE801",
          iconLeft: ""
        },
        {
          code: "RKG001",
          iconLeft: ""
        },
        {
          code: "ROE001",
          iconLeft: ""
        },
        {
          code: "ROE301",
          iconLeft: ""
        },
        {
          code: "ROG001",
          iconLeft: ""
        },
        {
          code: "Slovenská národná knižnica",
          iconLeft: ""
        },
        {
          code: "Slovenská národná knižnica v Martine",
          iconLeft: ""
        },
        {
          code: "SME801",
          iconLeft: ""
        },
        {
          code: "SMG506",
          iconLeft: ""
        },
        {
          code: "snk",
          iconLeft: ""
        },
        {
          code: "SNK",
          iconLeft: ""
        },
        {
          code: "SNK 10000",
          iconLeft: ""
        },
        {
          code: "snkburkfra",
          iconLeft: ""
        },
        {
          code: "snkrbvumm",
          iconLeft: ""
        },
        {
          code: "SOE801",
          iconLeft: ""
        },
        {
          code: "SOG001",
          iconLeft: ""
        },
        {
          code: "STG001",
          iconLeft: ""
        },
        {
          code: "SUG001",
          iconLeft: ""
        },
        {
          code: "SVE803",
          iconLeft: ""
        },
        {
          code: "SVE951",
          iconLeft: ""
        },
        {
          code: "SVKKK 900000",
          iconLeft: ""
        },
        {
          code: "Štátna vedecká knižnica v Banskej Bystrici",
          iconLeft: ""
        },
        {
          code: "Štátna vedecká knižnica v Prešove",
          iconLeft: ""
        },
        {
          code: "TAE001",
          iconLeft: ""
        },
        {
          code: "TAE301",
          iconLeft: ""
        },
        {
          code: "TAE801",
          iconLeft: ""
        },
        {
          code: "TAE803",
          iconLeft: ""
        },
        {
          code: "TAG001",
          iconLeft: ""
        },
        {
          code: "TPG001",
          iconLeft: ""
        },
        {
          code: "TRE303",
          iconLeft: ""
        },
        {
          code: "TRE801",
          iconLeft: ""
        },
        {
          code: "TRG001",
          iconLeft: ""
        },
        {
          code: "TUE301",
          iconLeft: ""
        },
        {
          code: "TUE801",
          iconLeft: ""
        },
        {
          code: "TUG001",
          iconLeft: ""
        },
        {
          code: "UHE802",
          iconLeft: ""
        },
        {
          code: "UHG001",
          iconLeft: ""
        },
        {
          code: "UKB 300000",
          iconLeft: ""
        },
        {
          code: "ULC003",
          iconLeft: ""
        },
        {
          code: "ULD001",
          iconLeft: ""
        },
        {
          code: "ULE301",
          iconLeft: ""
        },
        {
          code: "ULG0001",
          iconLeft: ""
        },
        {
          code: "ULG001",
          iconLeft: ""
        },
        {
          code: "Universitätsbibliothek Greifswald",
          iconLeft: ""
        },
        {
          code: "Universitätsbibliothek Regensburg",
          iconLeft: ""
        },
        {
          code: "UOE803",
          iconLeft: ""
        },
        {
          code: "UOG001",
          iconLeft: ""
        },
        {
          code: "UOG502",
          iconLeft: ""
        },
        {
          code: "UOG505",
          iconLeft: ""
        },
        {
          code: "UOG507",
          iconLeft: ""
        },
        {
          code: "VKOL",
          iconLeft: ""
        },
        {
          code: "Vlastivědné muzeum Kyjov - Knihovna",
          iconLeft: ""
        },
        {
          code: "VSG001",
          iconLeft: ""
        },
        {
          code: "VSG501",
          iconLeft: ""
        },
        {
          code: "VYG001",
          iconLeft: ""
        },
        {
          code: "ZLE302",
          iconLeft: ""
        },
        {
          code: "ZLG001",
          iconLeft: ""
        },
        {
          code: "ZNE450",
          iconLeft: ""
        },
        {
          code: "ZNG001",
          iconLeft: ""
        },
        {
          code: "ZRE301",
          iconLeft: ""
        },
        {
          code: "ZRE802",
          iconLeft: ""
        },
        {
          code: "ZRE804",
          iconLeft: ""
        },
        {
          code: "ZRg001",
          iconLeft: ""
        },
        {
          code: "ZRG001",
          iconLeft: ""
        },
        {
          code: "ZRG503",
          iconLeft: ""
        }
      ]
    }]
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'pid',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'pid_paths',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'publication_places.search',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    isAnalyzed: true,
    supportsWildcards: false,
    translate: true

  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'publication_places.facet',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'publishers.search',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    isAnalyzed: true,
    supportsWildcards: false,
    translate: true

  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'publishers.facet',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'rels_ext_index.sort',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: false
  },
  {
    inputType: 'dropdown',
    valueType: 'string',
    code: 'root.model',
    iconLeft: '',
    valueSource: 'static',
    isRange: false,
    isAgg: true,
    translate: true,
    staticOptions: [{
      groupItems: [
        {
          code: 'archive',
          translate: true
        },
        {
          code: 'article',
          translate: true
        },
        {
          code: 'clippingsvolume',
          translate: true
        },
        {
          code: 'collection',
          translate: true
        },
        {
          code: 'convolute',
          translate: true
        },
        {
          code: 'graphic',
          translate: true
        },
        {
          code: 'internalpart',
          translate: true
        },
        {
          code: 'manuscript',
          translate: true
        },
        {
          code: 'map',
          translate: true
        },
        {
          code: 'monograph',
          translate: true
        },
        {
          code: 'monographunit',
          translate: true
        },
        {
          code: 'museumExhibit',
          translate: true
        },
        {
          code: 'ndkeperiodical',
          translate: true
        },
        {
          code: 'page',
          translate: true
        },
        {
          code: 'periodical',
          translate: true
        },
        {
          code: 'periodicalitem',
          translate: true
        },
        {
          code: 'periodicalvolume',
          translate: true
        },
        {
          code: 'picture',
          translate: true
        },
        {
          code: 'sheetmusic',
          translate: true
        },
        {
          code: 'soundrecording',
          translate: true
        },
        {
          code: 'soundunit',
          translate: true
        },
        {
          code: 'supplement',
          translate: true
        },
        {
          code: 'track',
          translate: true
        },
      ]
    }]
  },
  {
    inputType: 'text',
    valueType: 'string',
    code: 'root.pid',
    iconLeft: '',
    valueSource: 'none',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'root.title',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'root.title.sort',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'shelf_locators',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'subject_names_personal.search',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'subject_names_personal.facet',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'subject_names_corporate.search',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'subject_names_corporate.facet',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'subject_temporals.search',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'subject_temporals.facet',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: true
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'title.search',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    isAnalyzed: true,
    supportsWildcards: false,
    translate: true
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'title.sort',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    translate: false
  },
  {
    inputType: 'autocompleter',
    valueType: 'string',
    code: 'titles.search',
    iconLeft: '',
    valueSource: 'dynamic',
    isRange: false,
    isAgg: true,
    isAnalyzed: true,
    supportsWildcards: false,
    translate: false
  },
  {
    inputType: 'number',
    valueType: 'int',
    code: 'track.length',
    iconLeft: '',
    valueSource: 'none',
    isRange: true,
    isAgg: false,
    translate: false
  },
];