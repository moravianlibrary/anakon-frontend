import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { EnvironmentService } from '../../services/environment.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements OnInit {

  dropdownMenuItems = [
    'Správa uživatelů',
    'Správa uložených dotazů',
    'Odhlásit se'
  ];

  constructor(
    private envService: EnvironmentService,
    private router: Router,
    public auth: AuthService) {
  }

  ngOnInit(): void {
    this.logDevInfo();
  }

  menuItemClicked(item: string) {
    if (item === 'Správa uživatelů') {
      this.router.navigate(['/', 'users']);
    }
    else if (item === 'Správa uložených dotazů') {
      this.router.navigate(['/', 'templates']);
    }
    else if (item === 'Odhlásit se') {
      this.logout();
    }
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/', 'login']);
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

}
