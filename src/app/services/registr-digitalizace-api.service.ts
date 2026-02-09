import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class RegistrDigitalizaceApiService {
    private readonly base = '/rdcz/search';

    constructor(private http: HttpClient) { }

    // ✅ 1) hledání v "rdcz" core (to je to, co používá UI)
    searchByCcnb(ccnb: string, rows = 10, start = 0): Observable<any> {
        // fq musí být append (budeš jich mít víc)
        let params = new HttpParams()
            .set('q', '*')
            .set('start', String(start))
            .set('rows', String(rows))
            .set('sort', 'score desc')
            .set('mm', '100%')
            .set('qf', [
                'title_full^10.0',
                'nep_ccnb^6.6',
                'nep_isbn_str^5.5',
                'nep_issn^5.4',
                '_text_nolemmas^2.0',
                'title_nolemmas^3.0',
                'varnazev^1.1',
                'title_prefix^4.0',
                'title^1.5',
                'autor_first^4.2',
                'autor^1.2',
                '_text_'
            ].join(' '));

        params = params.append('fq', `ccnb:"${ccnb}" OR nep_ccnb:"${ccnb}"`);

        return this.http.get(`${this.base}/rdcz/select`, { params });
    }

    // ✅ 2) detail digobjekt přes titul_id (ten ti už jde)
    searchDigObjektByTitulId(titulId: string | number): Observable<any> {
        const params = new HttpParams()
            .set('rows', '100')
            .set('q', `titul_id:(${titulId})`);

        return this.http.get(`${this.base}/digobjekt/select`, { params });
    }
}
