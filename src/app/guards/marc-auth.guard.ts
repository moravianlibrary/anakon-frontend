import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
    providedIn: 'root'
})
export class MarcAuthGuard implements CanActivate {

    constructor(private authService: AuthService, private router: Router) { }

    canActivate(): boolean {
        if (this.authService.canMarc()) {
            return true;
        }

        if (this.authService.canKramerius()) {
            this.router.navigate(['/kramerius']);
        } else if (this.authService.canDtd()) {
            this.router.navigate(['/dtd']);
        } else if (this.authService.canUsers()) {
            this.router.navigate(['/users']);
        } else {
            this.router.navigate(['/login']);
        }

        return false;
    }
}
