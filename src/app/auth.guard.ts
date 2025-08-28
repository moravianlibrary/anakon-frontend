import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from './services/auth.service';

@Injectable({
    providedIn: 'root'
})
export class AuthGuard implements CanActivate {

    constructor(private authService: AuthService, private router: Router) { }

    canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
        if (this.authService.canMarc() || this.authService.canKramerius()) {
            return true;
        } else {
            if (this.authService.canUsers() || this.authService.canUsers()) {
                this.router.navigate(['/users']);
            } else {
                this.router.navigate(['/login']);
            }
            return false;
        }
    }

}
