import { Component } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-menu-left',
  templateUrl: './menu-left.component.html',
  styleUrl: './menu-left.component.scss'
})
export class MenuLeftComponent {

  url = '';

  constructor(private router: Router, public authService: AuthService, public auth: AuthService) {
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.url = ('/' + this.router.url.split('/')[1]) || '';
      });
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/', 'login']);
  }

}
