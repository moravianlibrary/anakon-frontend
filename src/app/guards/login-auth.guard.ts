import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
    providedIn: 'root'
})
export class LoginAuthGuard implements CanActivate {

    constructor(private auth: AuthService, private router: Router) { }

    canActivate(): boolean {
        if (!this.auth.isLoggedIn()) {
            return true;
        }

        if (this.auth.canMarc() || this.auth.canKramerius()) {
            this.router.navigate(['/']);
            return false;
        }

        if (this.auth.canDtd()) {
            this.router.navigate(['/dtd']);
            return false;
        }

        if (this.auth.canUsers()) {
            this.router.navigate(['/users']);
            return false;
        }

        this.router.navigate(['/']);
        return false;
    }
}
