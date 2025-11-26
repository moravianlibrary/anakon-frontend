import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EnvironmentService } from '../../services/environment.service';

@Component({
  selector: 'app-about',
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.scss']
})
export class AboutComponent {

  environmentInfo = {
    name: this.envService.get('environmentName'),
    code: this.envService.get('environmentCode'),
    devMode: this.envService.get('devMode'),
    useStaticRuntimeConfig: this.envService.get('useStaticRuntimeConfig'),
    anakonApiBaseUrl: this.envService.get('anakonApiServiceBaseUrl')
  }

  buildInfo = {
    git_commit_hash: this.envService.get('git_commit_hash'),
    git_tag: this.envService.get('git_tag'),
    git_dirty: this.envService.get('git_dirty'),
    build_date: this.envService.get('build_date'),
  };


  constructor(private envService: EnvironmentService) { }

}
