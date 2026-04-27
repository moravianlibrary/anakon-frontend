
import { Injectable, OnInit } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { User } from '../user-management/user.model';
import { EnvironmentService } from './environment.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  public user: User | undefined;

  constructor(private envService: EnvironmentService, private http: HttpClient, private router: Router) {
    this.initStorageListener();
  }

  private initStorageListener() {
    window.addEventListener('storage', (event: StorageEvent) => {
      if (event.key === 'username' || event.key === 'password') {
        const username = localStorage.getItem('username');
        const password = localStorage.getItem('password');

        if (!username || !password) {
          this.user = undefined;

          if (this.router.url !== '/login') {
            this.router.navigate(['/login']);
          }
        }
      }
    });
  }



  isLoggedIn(): boolean {
    return !!this.user;
  }

  checkUserCredentials(): Observable<any> {
    const username = localStorage.getItem('username');
    const password = localStorage.getItem('password');
    if (!username || !password) {
      this.redirectToLogin();
      return new Observable(observer => observer.complete());
    }
    return this.getUserInfo(username, password)
      .pipe(
        tap((response: any) => {
          let user = User.fromJson(response.user, password);
          if (user.accessRights.length === 0) {
            this.logout();
            this.redirectToLogin();
          } else {
            this.user = user;
          }
        }),
        catchError(error => {
          this.logout();
          this.redirectToLogin();
          throw error;
        })
      );
  }

  private getUserInfo(username: string, password: string): Observable<Object> {
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + btoa(`${username}:${password}`)
    });

    return this.http.get<any>(this.envService.get('anakonApiServiceBaseUrl') + `/user`, { headers })
  }

  private redirectToLogin(): void {
    this.router.navigate(['/login']);
  }

  getCredentials(): string {
    return `${this.user?.login}:${this.user?.password}`;
  }


  logout() {
    this.user = undefined;
    localStorage.removeItem('username');
    localStorage.removeItem('password');
  }

  login(username: string, password: string, callback: ((success: boolean, message: string) => void)) {
    return this.getUserInfo(username, password)
      .subscribe((response: any) => {
        let user = User.fromJson(response.user, password);
        if (user.accessRights.length === 0) {
          this.logout();
          callback(false, "Nemáte dostatečná oprávnění");
        } else {
          localStorage.setItem('username', username);
          localStorage.setItem('password', password);
          this.user = user;
          console.log(user);

          callback(true, "");
        }
      },
        error => {
          this.logout();
          if (error.status === 401) {
            callback(false, "Neplatné přihlašovací údaje, kontaktujte administrátora.");
          } else if (error.status === 403) {
            callback(false, "Účet byl zablokován");
          } else {
            callback(false, "Přihlášení se nezdařilo");
          }
        }
      );
  }

  canUsers() {
    return this.user?.accessRights.includes("USERS");
  }

  canMarc() {
    return this.user?.accessRights.includes("MARC");
  }

  canKramerius() {
    return this.user?.accessRights.includes("KRAMERIUS");
  }

  canDtd() {
    return this.user?.accessRights.includes("DTD");
  }

  hasMarcLibraryAllRight(lib: string): boolean {
    const L = (lib || '').toUpperCase();
    const set = new Set((this.user?.accessRights ?? []).map(r => (r || '').toUpperCase()));
    return set.has(`MARC_${L}_ALL`);
  }

  hasMarcAllRight(): boolean {
    const set = new Set((this.user?.accessRights ?? []).map(r => (r || '').toUpperCase()));
    return set.has('MARC_ALL');
  }

  hasMarcScopedRights(): boolean {
    const set = new Set((this.user?.accessRights ?? []).map(r => (r || '').toUpperCase()));
    return Array.from(set).some(r =>
      r.startsWith('MARC_') && r !== 'MARC_ALL'
    );
  }


  getMarcAllowedLibraries(): string[] {
    const set = new Set((this.user?.accessRights ?? []).map(r => (r || '').toUpperCase()));

    if (set.has('MARC_ALL')) return [];

    const libs = Array.from(set)
      .filter(r => r.startsWith('MARC_'))
      .map(r => r.split('_'))
      .filter(parts => parts.length >= 3)
      .map(parts => parts[1])
      .filter(Boolean);

    return Array.from(new Set(libs)).sort((a, b) => a.localeCompare(b, 'cs', { sensitivity: 'base' }));
  }

  getMarcAllowedBasesForLibrary(lib: string): string[] {
    const set = new Set((this.user?.accessRights ?? []).map(r => (r || '').toUpperCase()));

    if (set.has('MARC_ALL')) return [];

    const L = (lib || '').toUpperCase();
    if (!L) return [];

    if (set.has(`MARC_${L}_ALL`) || set.has(`${L}_ALL`)) {
      return [];
    }

    const bases = Array.from(set)
      .filter(r => r.startsWith(`MARC_${L}_`) && r.split('_').length === 3)
      .map(r => r.split('_')[2])
      .filter(Boolean);

    return Array.from(new Set(bases)).sort((a, b) => a.localeCompare(b, 'cs', { sensitivity: 'base' }));
  }
}
