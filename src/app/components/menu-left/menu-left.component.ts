import { Component } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { EnvironmentService } from '../../services/environment.service';

@Component({
  selector: 'app-menu-left',
  templateUrl: './menu-left.component.html',
  styleUrl: './menu-left.component.scss'
})
export class MenuLeftComponent {

  url = '';

  constructor(private router: Router, public authService: AuthService, public auth: AuthService,
    private envService: EnvironmentService) {
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.url = ('/' + this.router.url.split('/')[1]) || '';
      });
  }


  ngOnInit(): void {
    this.logDevInfo();
  }


  logDevInfo(): void {
    const devInfo = {
      useStaticRuntimeConfig: this.envService.get('useStaticRuntimeConfig'),
      devMode: this.envService.get('devMode'),
      environmentCode: this.envService.get('environmentCode'),
      environmentName: this.envService.get('environmentName'),

      anakonApiServiceBaseUrl: this.envService.get('anakonApiServiceBaseUrl'),

      elasticBaseUrl: this.envService.get('elasticBaseUrl'),
      //elasticLogin: this.envService.get('elasticLogin'),
      //elasticPassword: this.envService.get('elasticPassword'),    

      gitCommitHash: this.envService.get('git_commit_hash'),
      gitTag: this.envService.get('git_tag'),
      buildDate: this.envService.get('build_date'),
    };
    console.log('Dev Info:', devInfo);
    if (devInfo.gitCommitHash) {
      console.log('https://github.com/trineracz/anakon-frontend/commit/' + devInfo.gitCommitHash);
    }
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/', 'login']);
  }

}
