import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
    providedIn: 'root'
})
export class DtdAuthGuard implements CanActivate {

    constructor(private authService: AuthService, private router: Router) { }

    canActivate(): boolean {
        if (this.authService.canDtd()) {
            return true;
        }

        if (this.authService.canMarc()) {
            this.router.navigate(['/marc']);
        } else if (this.authService.canKramerius()) {
            this.router.navigate(['/kramerius']);
        } else if (this.authService.canUsers()) {
            this.router.navigate(['/users']);
        } else {
            this.router.navigate(['/login']);
        }

        return false;
    }
}
