// import {
//   HttpEvent,
//   HttpHandler,
//   HttpInterceptor,
//   HttpRequest,
//   HttpResponse
// } from '@angular/common/http';
// import { Injectable } from '@angular/core';
// import { Observable, of } from 'rxjs';
// import { tap } from 'rxjs/operators';

// @Injectable()
// export class CacheInterceptor implements HttpInterceptor {
//   private cache = new Map<string, HttpResponse<any>>();

//   intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
//     if (req.method !== 'GET') {
//       return next.handle(req);
//     }

//     const cachedResponse = this.cache.get(req.urlWithParams);
//     if (cachedResponse) {
//       return of(cachedResponse.clone());
//     }

//     return next.handle(req).pipe(
//       tap(event => {
//         if (event instanceof HttpResponse) {
//           this.cache.set(req.urlWithParams, event.clone());
//         }
//       })
//     );
//   }
// }

import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
  HttpResponse
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class CacheInterceptor implements HttpInterceptor {
  private cache = new Map<string, HttpResponse<any>>();

  private readonly noCachePatterns = [
    /\/user(\/|$)/,
    /\/user-queries(\/|$)/
  ];

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const isGet = req.method === 'GET';
    const url = req.urlWithParams;

    if (!isGet) {
      return next.handle(req).pipe(
        tap(evt => {
          if (evt instanceof HttpResponse) {
            if (this.noCachePatterns.some(re => re.test(req.url))) {
              this.invalidateByPattern(this.noCachePatterns);
            } else {
              const base = this.basePath(req.url);
              this.invalidateByUrlPart(base);
            }
          }
        })
      );
    }

    const skipBecauseHeader = req.headers.has('x-skip-cache');
    const skipBecausePattern = this.noCachePatterns.some(re => re.test(url));
    const skipBecauseCC = /no-cache|no-store/i.test(req.headers.get('Cache-Control') || '');

    if (skipBecauseHeader || skipBecausePattern || skipBecauseCC) {
      return next.handle(req);
    }

    const cached = this.cache.get(url);
    if (cached) {
      return of(cached.clone());
    }

    return next.handle(req).pipe(
      tap(evt => {
        if (evt instanceof HttpResponse) {
          this.cache.set(url, evt.clone());
        }
      })
    );
  }

  private invalidateByPattern(patterns: RegExp[]) {
    for (const key of Array.from(this.cache.keys())) {
      if (patterns.some(re => re.test(key))) {
        this.cache.delete(key);
      }
    }
  }

  private invalidateByUrlPart(part: string) {
    for (const key of Array.from(this.cache.keys())) {
      if (key.includes(part)) {
        this.cache.delete(key);
      }
    }
  }

  private basePath(url: string): string {
    const i = url.indexOf('?');
    return i === -1 ? url : url.slice(0, i);
  }
}

