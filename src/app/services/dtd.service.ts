import { HttpClient, HttpHeaders, HttpParams, HttpResponse } from '@angular/common/http';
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
    private auth: AuthService
  ) { }

  private headers(): HttpHeaders {
    return new HttpHeaders()
      .set('Content-Type', 'application/json; charset=utf-8')
      .set('Authorization', 'Basic ' + btoa(this.auth.getCredentials()));
  }

  private getJson<T>(path: string, params: HttpParams | {} = {}): Observable<T> {
    return this.http.get<T>(`${this.base}/${path}`, { params, headers: this.headers() });
  }

  private getText(path: string): Observable<string> {
    return this.http.get(`${this.base}/${path}`, { responseType: 'text', headers: this.headers() });
  }

  private postJson<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(`${this.base}/${path}`, body, { headers: this.headers() });
  }

  private deleteJson(path: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${path}`, { headers: this.headers() });
  }

  /* ---------- veřejné metody ---------------------------------- */

  getDefinitions() {
    return this.getJson<{ definitions: DtdDefinition[] }>('dtds/definitions');
  }

  getOutputFileUrl(id: string, fileName: string): string {
    return `${this.base}/dtds/${id}/output/${encodeURIComponent(fileName)}`;
  }

  getOutputFileBlob(id: string, fileName: string): Observable<HttpResponse<Blob>> {
    const url = `${this.base}/dtds/${id}/output/${encodeURIComponent(fileName)}`;
    return this.http.get(url, {
      headers: this.headers(),
      observe: 'response',
      responseType: 'blob'
    });
  }

  getOutputFileBuffer(id: string, fileName: string): Observable<HttpResponse<ArrayBuffer>> {
    const url = `${this.base}/dtds/${id}/output/${encodeURIComponent(fileName)}`;
    const headers = new HttpHeaders()
      .set('Authorization', 'Basic ' + btoa(this.auth.getCredentials()))
      .set('Accept', '*/*'); // žádný Content-Type na GET

    return this.http.get(url, {
      headers,
      observe: 'response',
      responseType: 'arraybuffer'
    });
  }

  /** POST /dtds – vytvoření dotazu */
  createDtd(body: unknown) {
    return this.postJson<Dtd>('dtds', body);
  }

  /** GET /dtds – seznam mých dotazů (vrací přímo Dtd[]) */
  getMyDtds(): Observable<Dtd[]> {
    return this.getJson<any>('dtds').pipe(
      map(res => {
        // backend může vracet různé tvary: {userQueries:[...]}, {dtds:[...]}, nebo přímo pole
        const raw: any[] = Array.isArray(res)
          ? res
          : (res?.dtds ?? res?.userQueries ?? res?.queries ?? []);
        return raw.map(this.normalizeDtd);
      })
    );
  }

  /** GET /dtds/{id} – detail dotazu (vrací přímo Dtd) */
  getDtd(id: string): Observable<Dtd> {
    return this.getJson<any>(`dtds/${id}`).pipe(
      map(res => this.normalizeDtd(res?.dtd ?? res))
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

  headOutputFile(id: string, fileName: string): Observable<HttpResponse<any>> {
    const url = `${this.base}/dtds/${id}/output/${encodeURIComponent(fileName)}`;
    return this.http.head(url, { headers: this.headers(), observe: 'response' });
  }

  /** GET /dtds/{id}/output/{file} – stáhnout jako text + přístup k hlavičkám (content-type) */
  getOutputFileText(id: string, fileName: string): Observable<HttpResponse<string>> {
    const url = `${this.base}/dtds/${id}/output/${encodeURIComponent(fileName)}`;
    return this.http.get(url, { headers: this.headers(), observe: 'response', responseType: 'text' });
  }

  // Pomocná utilita: vytáhne definici podle typu
  getDefinitionByType(type: string): Observable<DtdDefinition | undefined> {
    return this.getDefinitions().pipe(
      map(res => (res.definitions || []).find(d => d.type === type))
    );
  }

  /** převod různých backend tvarů na náš jednotný model */
  private normalizeDtd = (x: any): Dtd => ({
    id: x?.id,
    owner_login: x?.owner_login,
    type: x?.type,
    input_data: x?.input_data ?? {},
    status: (x?.status ?? x?.state) as Dtd['status'],   // <<< tady sjednocujeme
    created: x?.created,
    started: x?.started,
    finished: x?.finished,
  });
}

/* --- modely --- */
export interface Dtd {
  id: string;
  owner_login: string;
  type: string;
  input_data: any;
  status: 'CREATED' | 'COMPLETED' | 'FAILED' | 'KILLED';
  created: string;
  started?: string;
  finished?: string;
}

export interface DtdInputDef {
  name: string;
  type: string;
  default?: any;
  example?: any;
  description?: string;
  mandatory?: boolean;
  options?: string[];
}

export interface DtdOutputDef {
  file: string;
  mime_type?: string;
  mile_type?: string;
}

export interface DtdDefinition {
  type: string;
  description?: string;
  jar_name?: string;
  class_name?: string;
  inputs: DtdInputDef[];
  outputs?: DtdOutputDef[];
}
