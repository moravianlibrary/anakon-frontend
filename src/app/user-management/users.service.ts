import { Injectable } from '@angular/core';

export interface ScopedSection {
  id: string;
  label: string;
  items: string[];
}

export interface ScopedGroupConfig {
  key: string;
  label: string;
  scoped?: {
    prefix: string;
    allLabelKey: string;
    sections: ScopedSection[];
    optionsCount: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class UsersService {

  readonly adminRightsOrder = ['MARC', 'KRAMERIUS', 'DTD', 'USERS'];

  buildRightGroupsFromLibrariesMap(map: Record<string, string[]>): ScopedGroupConfig[] {
    const libsRaw = Object.keys(map || {}).sort((a, b) =>
      a.localeCompare(b, 'cs', { sensitivity: 'base' })
    );

    const sections: ScopedSection[] = libsRaw.map(libRaw => {
      const lib = this.toLibCode(libRaw);
      const basesRaw = (map[libRaw] || []).slice().sort((a, b) =>
        a.localeCompare(b, 'cs', { sensitivity: 'base' })
      );
      const bases = basesRaw.map(b => this.toBaseCode(b));

      return { id: lib, label: lib, items: bases };
    });

    const basesCount = sections.reduce((acc, s) => acc + s.items.length, 0);

    return this.adminRightsOrder.map(r => {
      if (r === 'MARC') {
        return {
          key: 'MARC',
          label: 'MARC',
          scoped: {
            prefix: '',
            allLabelKey: 'users.dialog.bases_all',
            sections,
            optionsCount: basesCount
          }
        };
      }
      return { key: r, label: r };
    });
  }

  getMainRights(accessRights: string[]): string[] {
    const set = new Set((accessRights || []).map(r => (r || '').toUpperCase()));
    return this.adminRightsOrder.filter(r => set.has(r));
  }

  getReadOnlyRightsView(rights: string[]): { key: string; sections?: { label: string; items: string[] }[] }[] {
    const set = new Set((rights || []).map(r => (r || '').toUpperCase()));
    const out: { key: string; sections?: { label: string; items: string[] }[] }[] = [];

    if (set.has('MARC')) {
      const libMap = new Map<string, string[]>();

      for (const r of set) {
        if (!r.startsWith('MARC_')) continue;
        const parts = r.split('_');

        if (parts.length === 2) {
          const lib = parts[1];
          if (!libMap.has(lib)) libMap.set(lib, []);
          continue;
        }

        if (parts.length === 3) {
          const lib = parts[1];
          const base = parts[2];
          if (!libMap.has(lib)) libMap.set(lib, []);
          libMap.get(lib)!.push(base);
        }
      }

      const sections = Array.from(libMap.entries())
        .sort(([a], [b]) => a.localeCompare(b, 'cs', { sensitivity: 'base' }))
        .map(([lib, bases]) => ({
          label: lib,
          items: [...new Set(bases)].sort((a, b) => a.localeCompare(b, 'cs', { sensitivity: 'base' }))
        }));

      out.push({ key: 'MARC', sections });
    }

    for (const key of ['KRAMERIUS', 'DTD', 'USERS']) {
      if (set.has(key)) out.push({ key });
    }

    return out;
  }

  countScopedSelected(rights: string[], group: ScopedGroupConfig): number {
    const set = this.toUpperSet(rights);
    const baseRights = this.getAllBaseRights(group);
    let count = 0;
    for (const r of baseRights) if (set.has(r)) count++;
    return count;
  }

  areAllScopedSelected(rights: string[], group: ScopedGroupConfig): boolean {
    const baseRights = this.getAllBaseRights(group);
    if (!baseRights.length) return false;
    return this.countScopedSelected(rights, group) === baseRights.length;
  }

  isScopedIndeterminate(rights: string[], group: ScopedGroupConfig): boolean {
    const baseRights = this.getAllBaseRights(group);
    const selected = this.countScopedSelected(rights, group);
    return selected > 0 && selected < baseRights.length;
  }

  toggleAllScoped(rights: string[], group: ScopedGroupConfig) {
    if (!group.scoped) return;

    const allSelected = this.areAllScopedSelected(rights, group);
    const set = this.toUpperSet(rights);

    this.ensurePrimaryRight(set, group.key);

    for (const s of group.scoped.sections) {
      const libR = this.toScopedValue(group.key, s.id);
      if (allSelected) set.delete(libR); else set.add(libR);

      for (const base of s.items) {
        const baseR = this.toScopedValue(group.key, s.id, base);
        if (allSelected) set.delete(baseR); else set.add(baseR);
      }
    }

    this.replaceRightsArray(rights, set);
  }

  countSectionScopedSelected(rights: string[], group: ScopedGroupConfig, sectionId: string): number {
    const set = this.toUpperSet(rights);
    const baseRights = this.getSectionBaseRights(group, sectionId);
    let count = 0;
    for (const r of baseRights) if (set.has(r)) count++;
    return count;
  }

  areAllSectionScopedSelected(rights: string[], group: ScopedGroupConfig, sectionId: string): boolean {
    const baseRights = this.getSectionBaseRights(group, sectionId);
    if (!baseRights.length) return false;
    return this.countSectionScopedSelected(rights, group, sectionId) === baseRights.length;
  }

  isSectionScopedIndeterminate(rights: string[], group: ScopedGroupConfig, sectionId: string): boolean {
    const baseRights = this.getSectionBaseRights(group, sectionId);
    const selected = this.countSectionScopedSelected(rights, group, sectionId);
    return selected > 0 && selected < baseRights.length;
  }

  toggleSectionScoped(rights: string[], group: ScopedGroupConfig, sectionId: string) {
    if (!group.scoped) return;

    const section = group.scoped.sections.find(s => this.toLibCode(s.id) === this.toLibCode(sectionId));
    if (!section) return;

    const set = this.toUpperSet(rights);
    this.ensurePrimaryRight(set, group.key);

    const allSelected = this.areAllSectionScopedSelected(rights, group, section.id);

    const libR = this.toScopedValue(group.key, section.id);

    if (allSelected) {
      set.delete(libR);
      for (const base of section.items) set.delete(this.toScopedValue(group.key, section.id, base));
    } else {
      set.add(libR);
      for (const base of section.items) set.add(this.toScopedValue(group.key, section.id, base));
    }

    this.replaceRightsArray(rights, set);
  }

  hasScopedItem(rights: string[], group: ScopedGroupConfig, item: string): boolean {
    if (!group.scoped) return false;
    const lib = this.findSectionIdForItem(group, item);
    if (!lib) return false;
    const set = this.toUpperSet(rights);
    return set.has(this.toScopedValue(group.key, lib, item));
  }

  toggleScopedItem(rights: string[], group: ScopedGroupConfig, item: string) {
    if (!group.scoped) return;

    const lib = this.findSectionIdForItem(group, item);
    if (!lib) return;

    const set = this.toUpperSet(rights);
    this.ensurePrimaryRight(set, group.key);

    set.add(this.toScopedValue(group.key, lib));

    const baseR = this.toScopedValue(group.key, lib, item);
    if (set.has(baseR)) set.delete(baseR); else set.add(baseR);

    this.replaceRightsArray(rights, set);
  }

  togglePrimaryRight(rights: string[], key: string) {
    const upKey = (key || '').toUpperCase();
    const idx = rights.findIndex(r => (r || '').toUpperCase() === upKey);
    const adding = idx === -1;

    if (adding) {
      rights.push(upKey);
      return;
    }

    rights.splice(idx, 1);

    for (let i = rights.length - 1; i >= 0; i--) {
      const r = (rights[i] || '').toUpperCase();
      if (r.startsWith(`${upKey}_`)) rights.splice(i, 1);
    }
  }

  hasPrimaryRight(rights: string[], key: string): boolean {
    const set = this.toUpperSet(rights);
    return set.has((key || '').toUpperCase());
  }

  toScopedValue(groupKey: string, lib: string, base?: string): string {
    const g = (groupKey || '').trim().toUpperCase();
    const l = (lib || '').trim().toUpperCase();
    if (!base) return `${g}_${l}`;
    const b = (base || '').trim().toUpperCase();
    return `${g}_${l}_${b}`;
  }

  private toLibCode(value: string): string {
    return (value || '').trim().toUpperCase();
  }

  private toBaseCode(value: string): string {
    return (value || '').trim().toUpperCase();
  }

  private getAllBaseRights(group: ScopedGroupConfig): string[] {
    const scoped = group.scoped;
    if (!scoped) return [];
    const out: string[] = [];
    for (const s of scoped.sections) {
      for (const base of s.items) out.push(this.toScopedValue(group.key, s.id, base));
    }
    return out;
  }

  private getSectionBaseRights(group: ScopedGroupConfig, sectionId: string): string[] {
    const scoped = group.scoped;
    if (!scoped) return [];
    const section = scoped.sections.find(s => this.toLibCode(s.id) === this.toLibCode(sectionId));
    if (!section) return [];
    return section.items.map(b => this.toScopedValue(group.key, section.id, b));
  }

  private findSectionIdForItem(group: ScopedGroupConfig, item: string): string | null {
    const scoped = group.scoped;
    if (!scoped) return null;
    const base = this.toBaseCode(item);
    for (const s of scoped.sections) {
      if (s.items.map(x => this.toBaseCode(x)).includes(base)) return s.id;
    }
    return null;
  }

  private toUpperSet(rights: string[]): Set<string> {
    return new Set((rights || []).map(r => (r || '').toUpperCase()));
  }

  private ensurePrimaryRight(set: Set<string>, key: string) {
    const up = (key || '').toUpperCase();
    if (!set.has(up)) set.add(up);
  }

  private replaceRightsArray(target: string[], set: Set<string>) {
    target.splice(0, target.length, ...Array.from(set));
  }
}
