

import { Component, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {

  constructor(private auth: AuthService, private router: Router) { }

  email: string;
  password: string;
  message = '';
  state = 'none';

  onLogin() {
    this.message = '';
    this.state = 'loading';
    console.log(this.email);
    console.log(this.password);


    this.auth.login(this.email, this.password, (success: boolean, message) => {
      if (success) {
        this.router.navigate(['/']);
      } else {
        this.state = 'failure';
        this.message = message;
      }
    });
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      this.onLogin();
    }
  }

}
