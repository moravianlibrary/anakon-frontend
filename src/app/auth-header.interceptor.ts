// import { Injectable } from '@angular/core';
// import {
//     HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpErrorResponse
// } from '@angular/common/http';
// import { Observable, throwError } from 'rxjs';
// import { catchError } from 'rxjs/operators';
// import { Router } from '@angular/router';
// import { AuthService } from './services/auth.service';
// import { EnvironmentService } from './services/environment.service';

// @Injectable()
// export class AuthHeaderInterceptor implements HttpInterceptor {
//     private base = this.env.get('anakonApiServiceBaseUrl').replace(/\/+$/, '');

//     constructor(private auth: AuthService, private env: EnvironmentService, private router: Router) { }

//     intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
//         const isApi =
//             req.url.startsWith(this.base + '/') || req.url === this.base || req.url.startsWith(this.base + '?');

//         const alreadyHasAuth = req.headers.has('Authorization');

//         let cloned = req;
//         if (isApi && !alreadyHasAuth) {
//             const token = this.makeBasicFromState();
//             if (token) cloned = req.clone({ setHeaders: { Authorization: 'Basic ' + token } });
//         }

//         return next.handle(cloned).pipe(
//             catchError((err: HttpErrorResponse) => {
//                 if (err && (err.status === 401 || err.status === 403)) {
//                     const onLoginRoute = this.router.url.startsWith('/login');
//                     const isLoginCheck = isApi && /\/user(?:\?|$)/.test(req.url); // GET /user kontrola přihlášení

//                     // 1) Login pokus selhal -> neřeš tady redirect, nech komponentu ukázat hlášku
//                     if (isLoginCheck) {
//                         return throwError(() => err);
//                     }

//                     // 2) Jsme už na /login -> další redirect nedělej (zabraň smyčkám)
//                     if (onLoginRoute) {
//                         return throwError(() => err);
//                     }

//                     // 3) Ostatní 401/403 -> odhlaš a pošli na login s jedním redirectem
//                     this.auth.logout();
//                     this.router.navigate(
//                         ['/login'],
//                         { queryParams: { redirectUrl: this.router.url || '/' }, replaceUrl: true }
//                     );
//                 }
//                 return throwError(() => err);
//             })
//         );
//     }

//     private makeBasicFromState(): string | '' {
//         const u = this.auth.user;
//         const login = u?.login ?? localStorage.getItem('username') ?? '';
//         const pass = u?.password ?? localStorage.getItem('password') ?? '';
//         if (!login || !pass) return '';
//         try { return btoa(unescape(encodeURIComponent(`${login}:${pass}`))); }
//         catch { return btoa(`${login}:${pass}`); }
//     }
// }
