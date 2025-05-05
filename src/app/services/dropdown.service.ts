import { Injectable } from "@angular/core";
import { Subject } from "rxjs";

@Injectable({
  providedIn: 'root',
})
export class DropdownService {
  private dropdowns: Map<string, Subject<boolean>> = new Map();
  private openDropdownId: string | null = null;

  registerDropdown(id: string): Subject<boolean> {
    if (!this.dropdowns.has(id)) {
      this.dropdowns.set(id, new Subject<boolean>());
    }
    return this.dropdowns.get(id)!;
  }

  openDropdown(id: string) {
    this.dropdowns.forEach((subject, key) => {
      if (key === id) {
        subject.next(true);
        this.openDropdownId = id;
      } else {
        subject.next(false);
      }
    });
  }

  closeDropdown(id: string) {
    if (this.openDropdownId === id) {
      const subject = this.dropdowns.get(id);
      if (subject) {
        subject.next(false);
        this.openDropdownId = null;
      }
    }
  }

  closeAllDropdowns() {
    this.dropdowns.forEach((subject) => {
      subject.next(false);
    });
    this.openDropdownId = null;
  }

  isAnyDropdownOpen(): boolean {
    return this.openDropdownId !== null;
  }
}
