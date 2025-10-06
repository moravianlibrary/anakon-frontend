import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';


@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'anakon-frontend';

  constructor(private translate: TranslateService) {
    let lang = 'cz';
    this.translate.setDefaultLang('cz');
    this.translate.use(lang);

    // this.api.searchAllAuthorsStartWithQuery('J');

    // this.api.searchDocsWithExactlyTwoDf100();
  }
}
