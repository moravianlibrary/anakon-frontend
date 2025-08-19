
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
            callback(false, "Neplatné přihlašovací údaje");
          } else if (error.status === 403) {
            callback(false, "Účet byl zablokován");
          } else {
            callback(false, "Přihlášení se nezdařilo");
          }
        }
      );
  }

  canAdminRead() {
    return this.user?.accessRights.includes("ADMIN_READ");
  }

  canAdminWrite() {
    return this.user?.accessRights.includes("ADMIN_WRITE");
  }

  canReadAll() {
    return this.user?.accessRights.includes("READ_ALL");
  }

  canWriteAll() {
    return this.user?.accessRights.includes("WRITE_ALL");
  }

  canDtd() {
    return this.user?.accessRights.includes("SHEDULE_DTD");
  }

}
