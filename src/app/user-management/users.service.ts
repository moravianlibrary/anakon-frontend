import { Injectable } from '@angular/core';
import { ScopedGroupConfig, ScopedSection } from './users-rights.model';

@Injectable({ providedIn: 'root' })
export class UsersService {

  readonly adminRightsOrder = ['MARC', 'KRAMERIUS', 'DTD', 'USERS'];
  private readonly ALL = 'ALL';

  private librariesMap: Record<string, string[]> = {};

  setLibrariesMap(map: Record<string, string[]>) {
    this.librariesMap = map || {};
  }


  private norm(v: any): string {
    return (v ?? '').toString().trim().toUpperCase();
  }

  private scopedKey(groupKey: string, libOrAll: string, baseOrAll?: string): string {
    const g = this.norm(groupKey);
    const l = this.norm(libOrAll);
    if (baseOrAll === undefined) return `${g}_${l}`;
    const b = this.norm(baseOrAll);
    return `${g}_${l}_${b}`;
  }

  private setFromRights(rights: string[]): Set<string> {
    return new Set((rights || []).map(r => this.norm(r)).filter(Boolean));
  }

  private writeBack(target: string[], set: Set<string>) {
    target.splice(0, target.length, ...Array.from(set));
  }

  private findSection(sections: ScopedSection[], id: string): ScopedSection | null {
    const target = this.norm(id);
    return sections.find(s => this.norm(s.id) === target) || null;
  }

  buildRightGroupsFromLibrariesMap(map: Record<string, string[]>): ScopedGroupConfig[] {
    this.setLibrariesMap(map || {});

    const libsRaw = Object.keys(map || {}).sort((a, b) =>
      a.localeCompare(b, 'cs', { sensitivity: 'base' })
    );

    const sections: ScopedSection[] = libsRaw.map(libRaw => {
      const lib = this.norm(libRaw);
      const basesRaw = (map[libRaw] || []).slice().sort((a, b) =>
        a.localeCompare(b, 'cs', { sensitivity: 'base' })
      );
      const bases = basesRaw.map(b => this.norm(b));
      return { id: lib, label: lib, items: bases };
    });

    const basesCount = sections.reduce((acc, s) => acc + (s.items?.length || 0), 0);

    const result = this.adminRightsOrder.map(r => {
      const key = this.norm(r);
      if (key === 'MARC') {
        const cfg: ScopedGroupConfig = {
          key,
          label: key,
          scoped: {
            sections,
            optionsCount: basesCount
          }
        };
        return cfg;
      }
      return { key, label: key };
    });

    return result;
  }

  getMainRights(accessRights: string[]): string[] {
    const set = this.setFromRights(accessRights);
    return this.adminRightsOrder.map(r => this.norm(r)).filter(r => set.has(r));
  }

  hasPrimaryRight(rights: string[], key: string): boolean {
    const set = this.setFromRights(rights);
    return set.has(this.norm(key));
  }

  togglePrimaryRight(rights: string[], key: string) {
    const k = this.norm(key);
    const set = this.setFromRights(rights);
    const had = set.has(k);

    if (!had) {
      set.add(k);
      if (k === 'MARC') {
        this.removeAllScopedFor(set, 'MARC');
        set.add(this.scopedKey('MARC', this.ALL));
      }
      this.writeBack(rights, set);
      return;
    }

    set.delete(k);
    this.removeAllScopedFor(set, k);
    this.writeBack(rights, set);
  }

  countSectionSelected(rights: string[], group: ScopedGroupConfig, sectionId: string): number {
    const scoped = group.scoped;
    if (!scoped) return 0;

    const section = this.findSection(scoped.sections, sectionId);
    if (!section) return 0;

    const set = this.setFromRights(rights);
    const g = this.norm(group.key);
    const lib = this.norm(section.id);

    if (!section.items?.length) return 0;

    const globalAll = this.scopedKey(g, this.ALL);
    const libAll = this.scopedKey(g, lib, this.ALL);

    if (set.has(globalAll) || set.has(libAll)) return section.items.length;

    let count = 0;
    for (const base of section.items) {
      if (set.has(this.scopedKey(g, lib, base))) count++;
    }
    return count;
  }

  isSectionAllSelected(rights: string[], group: ScopedGroupConfig, sectionId: string): boolean {
    const scoped = group.scoped;
    if (!scoped) return false;

    const section = this.findSection(scoped.sections, sectionId);
    if (!section) return false;

    const set = this.setFromRights(rights);
    const g = this.norm(group.key);
    const lib = this.norm(section.id);

    const globalAll = this.scopedKey(g, this.ALL);
    const libAll = this.scopedKey(g, lib, this.ALL);

    if (!section.items?.length) {
      return set.has(globalAll) || set.has(libAll);
    }

    return this.countSectionSelected(rights, group, section.id) === section.items.length;
  }

  isSectionIndeterminate(rights: string[], group: ScopedGroupConfig, sectionId: string): boolean {
    const scoped = group.scoped;
    if (!scoped) return false;

    const section = this.findSection(scoped.sections, sectionId);
    if (!section) return false;

    if (!section.items?.length) return false;

    const selected = this.countSectionSelected(rights, group, section.id);
    return selected > 0 && selected < section.items.length;
  }

  hasScopedItem(rights: string[], group: ScopedGroupConfig, sectionId: string, base: string): boolean {
    const scoped = group.scoped;
    if (!scoped) return false;

    const section = this.findSection(scoped.sections, sectionId);
    if (!section) return false;

    const set = this.setFromRights(rights);
    const g = this.norm(group.key);
    const lib = this.norm(section.id);
    const b = this.norm(base);

    const globalAll = this.scopedKey(g, this.ALL);
    const libAll = this.scopedKey(g, lib, this.ALL);

    if (set.has(globalAll)) return true;
    if (set.has(libAll)) return true;

    return set.has(this.scopedKey(g, lib, b));
  }

  toggleSectionScoped(rights: string[], group: ScopedGroupConfig, sectionId: string) {
    const scoped = group.scoped;
    if (!scoped) return;

    const section = this.findSection(scoped.sections, sectionId);
    if (!section) return;

    const set = this.setFromRights(rights);
    const g = this.norm(group.key);
    const lib = this.norm(section.id);

    this.ensurePrimaryRight(set, g);
    this.expandGlobalAllIfNeeded(set, group);

    const libAll = this.scopedKey(g, lib, this.ALL);

    if (!section.items?.length) {
      if (set.has(libAll)) set.delete(libAll);
      else set.add(libAll);

      this.compressToGlobalAllIfPossible(set, group);
      this.cleanupPrimaryIfNoScoped(set, group);
      this.writeBack(rights, set);
      return;
    }

    if (set.has(libAll)) {
      set.delete(libAll);
      for (const base of section.items) set.delete(this.scopedKey(g, lib, base));
    } else {
      set.add(libAll);
      for (const base of section.items) set.delete(this.scopedKey(g, lib, base));
    }

    this.compressToGlobalAllIfPossible(set, group);
    this.cleanupPrimaryIfNoScoped(set, group);

    this.writeBack(rights, set);
  }

  private cleanupPrimaryIfNoScoped(set: Set<string>, group: ScopedGroupConfig) {
    const g = this.norm(group.key);
    if (g !== 'MARC') return;

    const hasAnyScoped = Array.from(set).some(r => this.norm(r).startsWith('MARC_'));

    if (!hasAnyScoped) {
      set.delete('MARC');
    }
  }


  toggleScopedItem(rights: string[], group: ScopedGroupConfig, sectionId: string, base: string) {
    const scoped = group.scoped;
    if (!scoped) return;

    const section = this.findSection(scoped.sections, sectionId);
    if (!section) return;

    if (!section.items?.length) return;

    const set = this.setFromRights(rights);
    const g = this.norm(group.key);
    const lib = this.norm(section.id);
    const b = this.norm(base);

    this.ensurePrimaryRight(set, g);
    this.expandGlobalAllIfNeeded(set, group);

    const libAll = this.scopedKey(g, lib, this.ALL);
    const baseRight = this.scopedKey(g, lib, b);

    if (set.has(libAll)) {
      set.delete(libAll);
      for (const bb of section.items) set.add(this.scopedKey(g, lib, bb));

      if (set.has(baseRight)) set.delete(baseRight);
      else set.add(baseRight);
    } else {
      if (set.has(baseRight)) set.delete(baseRight);
      else set.add(baseRight);

      const allSelectedNow = section.items.every(bb => set.has(this.scopedKey(g, lib, bb)));
      if (allSelectedNow && section.items.length) {
        for (const bb of section.items) set.delete(this.scopedKey(g, lib, bb));
        set.add(libAll);
      }
    }

    const hasAnyBase = section.items.some(bb => set.has(this.scopedKey(g, lib, bb)));
    const hasLibAll = set.has(libAll);

    if (!hasAnyBase && !hasLibAll) {
      for (const bb of section.items) set.delete(this.scopedKey(g, lib, bb));
    }

    this.compressToGlobalAllIfPossible(set, group);
    this.cleanupPrimaryIfNoScoped(set, group);

    this.writeBack(rights, set);
  }

  getReadOnlyRightsView(rights: string[]): Array<{
    key: string;
    allSelected?: boolean;
    selectedCount?: number;
    totalCount?: number;
    sections?: Array<{
      label: string;
      items: string[];
      allSelected?: boolean;
      indeterminate?: boolean;
      selectedCount?: number;
      totalCount?: number;
    }>;
  }> {
    const set = this.setFromRights(rights);
    const out: any[] = [];

    const libs = Object.keys(this.librariesMap || {})
      .map(libRaw => {
        const lib = this.norm(libRaw);
        const bases = (this.librariesMap[libRaw] || []).map(b => this.norm(b)).filter(Boolean);
        const uniqBases = Array.from(new Set(bases)).sort((a, b) =>
          a.localeCompare(b, 'cs', { sensitivity: 'base' })
        );
        return { lib, bases: uniqBases };
      })
      .filter(x => x.bases.length > 0)
      .sort((a, b) => a.lib.localeCompare(b.lib, 'cs', { sensitivity: 'base' }));

    if (set.has('MARC')) {
      const globalAll = this.scopedKey('MARC', this.ALL);

      if (set.has(globalAll)) {
        out.push({
          key: 'MARC',
          allSelected: true,
          sections: [{ label: '', items: ['Vše'], allSelected: true }]
        });
      } else {
        const sectionsView = libs
          .map(({ lib, bases }) => {
            const totalCount = bases.length;

            const libAll = this.scopedKey('MARC', lib, this.ALL);
            const hasLibAll = set.has(libAll);

            const selectedBases = hasLibAll
              ? []
              : bases.filter(b => set.has(this.scopedKey('MARC', lib, b)));

            const selectedCount = hasLibAll ? totalCount : selectedBases.length;

            if (selectedCount === 0) return null;

            const allSelected = selectedCount === totalCount;
            const indeterminate = !allSelected && selectedCount > 0;

            return {
              label: lib,
              totalCount,
              selectedCount,
              allSelected,
              indeterminate,
              items: allSelected ? ['Vše'] : selectedBases
            };
          })
          .filter(Boolean);

        const libsTotal = libs.length;
        const libsSelected = sectionsView.length;

        const allSelected =
          libsTotal > 0 &&
          libsSelected === libsTotal &&
          sectionsView.every((s: any) => s.allSelected === true);

        out.push({
          key: 'MARC',
          allSelected,
          selectedCount: allSelected ? undefined : libsSelected,
          totalCount: allSelected ? undefined : libsTotal,
          sections: sectionsView
        });
      }
    }

    for (const key of ['KRAMERIUS', 'DTD', 'USERS']) {
      if (set.has(key)) out.push({ key });
    }

    return out;
  }



  private expandGlobalAllIfNeeded(set: Set<string>, group: ScopedGroupConfig) {
    if (this.norm(group.key) !== 'MARC') return;

    const globalAll = this.scopedKey('MARC', this.ALL);
    if (!set.has(globalAll)) return;

    set.delete(globalAll);

    const scoped = group.scoped;
    if (!scoped) return;

    for (const s of scoped.sections) {
      const lib = this.norm(s.id);
      set.add(this.scopedKey('MARC', lib, this.ALL));
      for (const b of (s.items || [])) {
        set.delete(this.scopedKey('MARC', lib, b));
      }
    }
  }

  private compressToGlobalAllIfPossible(set: Set<string>, group: ScopedGroupConfig) {
    if (this.norm(group.key) !== 'MARC') return;

    const scoped = group.scoped;
    if (!scoped) return;

    for (const s of scoped.sections) {
      const lib = this.norm(s.id);
      const libAll = this.scopedKey('MARC', lib, this.ALL);

      if (!s.items?.length) {
        if (!set.has(libAll)) return;
        continue;
      }

      if (set.has(libAll)) continue;

      const allBasesExplicit = s.items.length > 0 && s.items.every(b =>
        set.has(this.scopedKey('MARC', lib, b))
      );

      if (!allBasesExplicit) return;
    }

    for (const s of scoped.sections) {
      const lib = this.norm(s.id);
      set.delete(this.scopedKey('MARC', lib, this.ALL));
      for (const b of (s.items || [])) set.delete(this.scopedKey('MARC', lib, b));
    }
    set.add(this.scopedKey('MARC', this.ALL));
  }

  private removeAllScopedFor(set: Set<string>, key: string) {
    const upKey = this.norm(key);
    for (const r of Array.from(set)) {
      if (this.norm(r).startsWith(`${upKey}_`)) set.delete(r);
    }
  }

  private ensurePrimaryRight(set: Set<string>, key: string) {
    const up = this.norm(key);
    if (!set.has(up)) set.add(up);
  }
}
