import { Injectable } from '@angular/core';
import { EnvironmentService } from './environment.service';
import { AuthService } from './auth.service';
import { HttpHeaders } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class CoreApiService {
  constructor(
    private env: EnvironmentService,
    private auth: AuthService
  ) { }

  get baseUrl(): string {
    return this.env.get('anakonApiServiceBaseUrl');
  }

  get authHeader(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json; charset=utf-8',
      'Authorization': 'Basic ' + btoa(this.auth.getCredentials())
    });
  }
}
