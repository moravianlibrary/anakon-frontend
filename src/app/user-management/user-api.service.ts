import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../services/auth.service';
import { User } from './user.model';

@Injectable({
  providedIn: 'root'
})
export class UserApiService {

  private static userApiUrl = `https://api.anakon.trinera.cloud/api/v2`;

  constructor(private http: HttpClient, private auth: AuthService) { }

  private get(path: string, params: any = {}): Observable<Object> {
    const url = `${UserApiService.userApiUrl}/${path}`;
    let headers = new HttpHeaders()
      .set('Content-Type', 'application/json; charset=utf-8')
      .set('Authorization', 'Basic ' + btoa(this.auth.getCredentials()));
    return this.http.get(url, { params: params, headers: headers });
  }


  private post(path: string, body: any): Observable<Object> {
    const url = `${UserApiService.userApiUrl}/${path}`;
    let headers = new HttpHeaders()
      .set('Content-Type', 'application/json; charset=utf-8')
      .set('Authorization', 'Basic ' + btoa(this.auth.getCredentials()));
    return this.http.post(url, body, { headers: headers });
  }

  getUsers(): Observable<User[]> {
    return this.get('users').pipe(map((response: any) => {
      let users = User.fromJsonArray(response.users);
      return users;
    }));
  }

  getUser(userId: string): Observable<User> {
    return this.get(`users/${userId}`).pipe(map((response: any) => {
      let user = User.fromJson(response.user);
      return user;
    }));
  }

  changeUserRights(userId: string, rights: string[]): Observable<User> {
    const body = { access_rights: rights };
    return this.post(`users/${userId}/access-rights`, body).pipe(map((response: any) => {
      let user = User.fromJson(response);
      return user;
    }));
  }

  changeUserName(userId: string, userName: string): Observable<User> {
    const body = { name: userName };
    return this.post(`users/${userId}/name`, body).pipe(map((response: any) => {
      let user = User.fromJson(response);
      return user;
    }));
  }

  changeUserInstitution(userId: string, userInstitution: string): Observable<User> {
    const body = { institution: userInstitution };
    return this.post(`users/${userId}/institution`, body).pipe(map((response: any) => {
      let user = User.fromJson(response);
      return user;
    }));
  }

  resetUserPassword(userId: string): Observable<User> {
    const body = {};
    return this.post(`users/${userId}/reset-password`, body).pipe(map((response: any) => {
      let user = User.fromJson(response.user);
      return user;
    }));
  }

  // archiveUser(userLogin: string): Observable<User> {
  //   const body = {};
  //   return this.post(`users/${userLogin}/archive`, body).pipe(map((response: any) => {
  //     let user = User.fromJson(response);
  //     return user;
  //   }));
  // }

  // restoreUser(userLogin: string): Observable<User> {
  //   const body = {};
  //   return this.post(`users/${userLogin}/restore`, body).pipe(map((response: any) => {
  //     let user = User.fromJson(response);
  //     return user;
  //   }));
  // }

  createUser(email: string, name: string, institution: string, rights: string[]): Observable<User> {
    const body = {
      email: email,
      name: name,
      institution: institution,
      access_rights: rights
    };
    return this.post(`users`, body).pipe(map((response: any) => {
      let user = User.fromJson(response);
      return user;
    }));
  }

}
