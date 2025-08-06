import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { EnvironmentService } from './environment.service';
import { AuthService } from './auth.service';
import { Observable, map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DtdService {
  private base = this.env.get('anakonApiServiceBaseUrl');

  constructor(
    private http: HttpClient,
    private env: EnvironmentService,
    private auth: AuthService) { }

  private headers(): HttpHeaders {
    return new HttpHeaders()
      .set('Content-Type', 'application/json; charset=utf-8')
      .set('Authorization', 'Basic ' + btoa(this.auth.getCredentials()));
  }

  private getJson<T>(path: string, params: HttpParams | {} = {}): Observable<T> {
    return this.http.get<T>(`${this.base}/${path}`, {
      params,
      headers: this.headers()
    });
  }

  private getText(path: string): Observable<string> {
    return this.http.get(`${this.base}/${path}`, {
      responseType: 'text',
      headers: this.headers()
    });
  }

  private postJson<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(`${this.base}/${path}`, body, {
      headers: this.headers()
    });
  }

  private deleteJson(path: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${path}`, {
      headers: this.headers()
    });
  }

  /* ---------- veřejné metody ---------------------------------- */

  /** POST /dtds – vytvoření dotazu */
  createDtd(body: unknown) {
    return this.postJson<Dtd>('dtds', body);
  }

  /** GET /dtds – seznam mých dotazů */
  getMyDtds() {
    return this.getJson<{ dtds: Dtd[] }>('dtds');
  }


  /** GET /dtds/{id} – detail dotazu */
  getDtd(id: string) {
    return this.getJson<{ dtd: Dtd }>(`dtds/${id}`).pipe(
      map(r => r.dtd)
    );
  }

  /** GET /dtds/{id}/log – textový log */
  getDtdLog(id: string) {
    return this.getText(`dtds/${id}/log`);
  }

  /** DELETE /dtds/{id} */
  deleteDtd(id: string) {
    return this.deleteJson(`dtds/${id}`);
  }

  /** POST /dtds/{id}/kill */
  killDtd(id: string) {
    return this.postJson<void>(`dtds/${id}/kill`, {});
  }
}


export interface Dtd {
  id: string;
  owner_login: string;
  type: string;
  input_data: any;
  status: 'CREATED' | 'COMPLETE' | 'FAILED' | 'KILLED';
  created: string;
  started?: string;
  finished?: string;
}
