import { Component, OnInit } from '@angular/core';
import { DtdService, DtdDefinition, DtdInputDef, DtdOutputDef } from '../../../services/dtd.service';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

type Dir = 'asc' | 'desc';

@Component({
  selector: 'app-dtd-template-run',
  templateUrl: './dtd-template-run.component.html',
  styleUrl: './dtd-template-run.component.scss'
})
export class DtdTemplateRunComponent implements OnInit {
  code = this.route.snapshot.paramMap.get('code') || '';
  loading = true;
  error?: string;

  definition?: DtdDefinition;
  inputs: DtdInputDef[] = [];
  values: Record<string, any> = {};
  errors: string[] = [];

  outputs: DtdOutputDef[] = [];

  readonly LOG_FILE = '__LOG__';



  constructor(
    private dtd: DtdService,
    private router: Router,
    private route: ActivatedRoute,
    private translate: TranslateService
  ) { }

  ngOnInit(): void {
    this.dtd.getDefinitions().subscribe({
      next: res => {
        const defs = res.definitions || [];
        const def = defs.find(d => d.type?.toLowerCase() === this.code.toLowerCase());
        if (!def) {
          this.error = this.translate.instant(
            'dtdTemplateRun.errors.template_not_found',
            { code: this.code }
          );
          this.loading = false;
          return;
        }
        this.definition = def;
        this.inputs = def.inputs || [];
        this.outputs = def.outputs || [];

        this.initValues(this.inputs);
        this.loading = false;
      },
      error: () => {
        this.error = this.translate.instant('dtdTemplateRun.errors.load_definitions_failed');
        this.loading = false;
      }
    });
  }

  getDropdownId(name: string) {
    return `enum-dd-${name}`;
  }

  onEnumSelect(name: string, value: any) {
    this.values[name] = value;
  }

  onEnumClear(name: string) {
    this.values[name] = '';
  }



  get outputsVm(): Array<{ file: string; mime?: string | null; kind: 'file' | 'log' }> {
    const defs: Array<{ file: string; mime?: string | null; kind: 'file' | 'log' }> =
      (this.outputs || []).map(o => ({
        file: o.file,
        mime: o.mime_type || o.mile_type || null,
        kind: 'file'
      }));

    defs.push({
      file: this.LOG_FILE,
      mime: 'text/plain',
      kind: 'log'
    });

    return defs;
  }

  getFriendlyType(mimeOrFile?: string | null): string {
    if (mimeOrFile === this.LOG_FILE) return 'Log';

    const s = (mimeOrFile || '').toLowerCase();
    if (s.includes('json') || s.endsWith('.json')) return 'JSON';
    if (s.includes('csv') || s.endsWith('.csv')) return 'CSV';
    if (s.includes('text') || s.endsWith('.txt') || s.endsWith('.log')) return 'Text';

    return 'Soubor';
  }

  iconForOutput(o: { file: string; mime?: string | null; kind?: 'file' | 'log' }): string {
    if (o.kind === 'log' || o.file === this.LOG_FILE) return 'document-text';

    const s = (o.mime || o.file || '').toLowerCase();

    if (s.includes('csv') || s.endsWith('.csv')) return 'grid-6';
    if (s.includes('json') || s.endsWith('.json')) return 'simcard';
    if (s.includes('text') || s.endsWith('.txt') || s.endsWith('.log')) return 'document';

    return 'document';
  }

  private initValues(inputs: DtdInputDef[]) {
    this.values = {};
    for (const inp of inputs) {
      const defVal = inp.default;
      switch (inp.type) {
        case 'integer':
          this.values[inp.name] = this.toInt(defVal, null);
          break;
        case 'boolean':
          this.values[inp.name] = typeof defVal === 'boolean' ? defVal : false;
          break;
        case 'date':
          // očekáváme YYYY-MM-DD
          this.values[inp.name] = typeof defVal === 'string' ? defVal : '';
          break;
        case 'enum':
          // necháme prázdné, nebo default je string; enum zobrazíme přes <datalist>
          this.values[inp.name] = typeof defVal === 'string'
            ? defVal
            : (inp.options?.[0] ?? '');
          break;
        case 'list[string]':
          // v UI jako čárkami oddělený řetězec
          if (Array.isArray(defVal)) {
            this.values[inp.name] = defVal.join(', ');
          } else {
            this.values[inp.name] = '';
          }
          break;
        default:
          this.values[inp.name] = defVal ?? '';
      }
    }
  }

  getDatalistId(name: string) {
    return `enum-${name}-options`;
  }

  backToTemplateList() {
    this.router.navigate(['/dtd/new']);
  }

  run(): void {
    if (!this.definition) return;

    const parsed: Record<string, any> = {};
    this.errors = [];

    for (const inp of this.inputs) {
      const raw = this.values[inp.name];

      if (inp.mandatory) {
        if (!this.hasValue(inp.type, raw)) {
          this.errors.push(
            this.translate.instant('dtdTemplateRun.errors.field_required', { name: inp.name })
          );
          continue;
        }
      }

      switch (inp.type) {
        case 'integer': {
          const n = this.toInt(raw, null);
          if (n === null && inp.mandatory) {
            this.errors.push(
              this.translate.instant('dtdTemplateRun.errors.field_integer', { name: inp.name })
            );
          } else {
            parsed[inp.name] = n;
          }
          break;
        }
        case 'boolean':
          parsed[inp.name] = !!raw;
          break;
        case 'date':
          parsed[inp.name] = (raw ?? '').toString();
          break;
        case 'enum': {
          const v = (raw ?? '').toString();
          if (v && inp.options && inp.options.length && !inp.options.includes(v)) {
            this.errors.push(
              this.translate.instant('dtdTemplateRun.errors.field_enum_invalid', {
                name: inp.name,
                value: v
              })
            );
          } else {
            parsed[inp.name] = v;
          }
          break;
        }
        case 'list[string]': {
          const arr = (raw ?? '')
            .toString()
            .split(',')
            .map((s: any) => s.trim())
            .filter((s: any) => s.length > 0);
          if (inp.mandatory && arr.length === 0) {
            this.errors.push(
              this.translate.instant('dtdTemplateRun.errors.field_list_required', {
                name: inp.name
              })
            );
          } else {
            parsed[inp.name] = arr;
          }
          break;
        }
        default:
          parsed[inp.name] = raw;
      }
    }

    if (this.errors.length) return;

    const body = {
      type: this.definition.type,
      input_data: parsed
    };

    this.dtd.createDtd(body).subscribe({
      next: () => this.router.navigate(['/dtd']),
      error: () => {
        this.errors = [
          this.translate.instant('dtdTemplateRun.errors.create_failed')
        ];
      }
    });
  }

  toggleBool(name: string) {
    this.values[name] = !this.values[name];
  }

  onBoolKeydown(name: string, ev: KeyboardEvent) {
    if (ev.key === ' ' || ev.key === 'Enter') {
      ev.preventDefault();
      this.toggleBool(name);
    }
  }

  /* ---------- helpers ---------- */

  private toInt(v: any, fallback: number | null): number | null {
    if (v === null || v === undefined || v === '') return fallback;
    const n = Number(v);
    return Number.isInteger(n) ? n : fallback;
  }

  private hasValue(type: string, raw: any): boolean {
    switch (type) {
      case 'integer': return raw !== null && raw !== undefined && raw !== '' && Number.isInteger(Number(raw));
      case 'boolean': return typeof raw === 'boolean' || raw === 'true' || raw === 'false';
      case 'date': return !!(raw ?? '').toString().trim();
      case 'enum': return !!(raw ?? '').toString().trim();
      case 'list[string]':
        return ((raw ?? '').toString().split(',').map((s: any) => s.trim()).filter(Boolean)).length > 0;
      default: return !!(raw ?? '').toString().trim();
    }
  }
}
