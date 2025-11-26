import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { MarcApiService } from './services/marc-api.service';
import { AuthService } from './services/auth.service';


@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'anakon-frontend';

  constructor(private translate: TranslateService, private marcApi: MarcApiService, public auth: AuthService) {
    let lang = 'cz';
    this.translate.setDefaultLang('cz');
    this.translate.use(lang);

    // this.marcApi.searchAllAuthorsStartWithQuery('J');

    // this.marcApi.searchDocsWithExactlyTwoDf100();
  }
}
