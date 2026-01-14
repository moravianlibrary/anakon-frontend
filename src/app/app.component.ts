import { Component } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from './services/auth.service';
import { MarcApiService } from './services/marc-api.service';


@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'anakon-frontend';

  constructor(private translate: TranslateService, public auth: AuthService) {
    let lang = 'cs';
    this.translate.setDefaultLang('cs');
    this.translate.use(lang);
  }


}
