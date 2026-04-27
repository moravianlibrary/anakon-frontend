import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CoreApiService } from './core-api.service';

@Injectable({ providedIn: 'root' })
export class RegistrDigitalizaceApiService {
    private readonly base: string;

    constructor(
        private http: HttpClient,
        private core: CoreApiService
    ) {
        this.base = `${this.core.baseUrl}/rdcz/search`;
    }

    searchByCcnb(ccnb: string, rows = 10, start = 0): Observable<any> {
        let params = new HttpParams()
            .set('q', '*')
            .set('start', String(start))
            .set('rows', String(rows))
            .set('sort', 'score desc')
            .set('mm', '100%');

        params = params.append('fq', `ccnb:"${ccnb}" OR nep_ccnb:"${ccnb}"`);

        return this.http.get(`${this.base}/rdcz/select`, {
            params,
            headers: this.core.authHeader
        });
    }

    searchDigObjektByTitulId(titulId: string | number): Observable<any> {
        const params = new HttpParams()
            .set('rows', '100')
            .set('q', `titul_id:(${titulId})`);

        return this.http.get(`${this.base}/digobjekt/select`, {
            params,
            headers: this.core.authHeader
        });
    }
}
