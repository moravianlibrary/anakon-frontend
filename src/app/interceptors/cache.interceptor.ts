import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class CacheInterceptor implements HttpInterceptor {
  private cache = new Map<string, HttpResponse<any>>();

  private readonly noCachePatterns = [
    /\/user(\/|$)/,
    /\/user-queries(\/|$)/,
    /\/dtds(\/|$)/,
    /\/dtds\/.+/
  ];

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (req.method !== 'GET') {
      return next.handle(req);
    }

    const pathOnly = this.pathOnly(req.url);
    if (this.noCachePatterns.some(re => re.test(pathOnly))) {
      return next.handle(req);
    }

    const key = req.urlWithParams;

    const cached = this.cache.get(key);
    if (cached) {
      return of(cached.clone());
    }

    return next.handle(req).pipe(
      tap(evt => {
        if (evt instanceof HttpResponse) {
          this.cache.set(key, evt.clone());
        }
      })
    );
  }


  private pathOnly(u: string): string {
    try {
      const url = new URL(u, 'http://local');
      return url.pathname;
    } catch {
      const q = u.indexOf('?');
      return q === -1 ? u : u.slice(0, q);
    }
  }
}