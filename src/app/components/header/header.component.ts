import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent {

  dropdownMenuItems = [
    'Správa uživatelů',
    'Odhlásit se'
  ];

  constructor(private router: Router, public auth: AuthService,) {
  }

  menuItemClicked(item: string) {
    console.log(item);

    if (item === 'Správa uživatelů') {
      this.router.navigate(['/', 'users']);
    }
    else if (item === 'Odhlásit se') {
      this.logout();
    }
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/', 'login']);
  }

}
