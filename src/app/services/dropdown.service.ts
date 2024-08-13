import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class DropdownService {
  private dropdowns: Map<string, Subject<boolean>> = new Map();

  registerDropdown(id: string): Subject<boolean> {
    const subject = new Subject<boolean>();
    this.dropdowns.set(id, subject);
    return subject;
  }

  openDropdown(id: string) {
    this.dropdowns.forEach((subject, key) => {
      if (key === id) {
        subject.next(true);
      } else {
        subject.next(false);
      }
    });
  }

  closeDropdown(id: string) {
    const subject = this.dropdowns.get(id);
    if (subject) {
      subject.next(false);
    }
  }
}
