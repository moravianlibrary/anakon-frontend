import { APP_INITIALIZER, NgModule } from "@angular/core";
import { AppComponent } from "./app.component";
import { HeaderComponent } from "./components/header/header.component";
import { BrowserModule } from "@angular/platform-browser";
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClient, HttpClientModule } from "@angular/common/http";
import { FormsModule } from "@angular/forms";
import { AppRoutingModule } from "./app-routing.module";
import { MarcSearchComponent } from './components/marc/marc-search/marc-search.component';
import { MarcComponent } from './components/marc/marc.component';
import { DropdownComponent } from './components/shared/dropdown/dropdown.component';
import { MarcResultsComponent } from './components/marc/marc-results/marc-results.component';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MarcResultComponent } from './components/marc/marc-result/marc-result.component';
import { HighlightPipe } from "./pipes/highlight.pipe";
import { UsersComponent } from './user-management/users/users.component';
import { LoginComponent } from './components/login/login.component';
import { AuthService } from "./services/auth.service";
import { PaginatorComponent } from './components/shared/paginator/paginator.component';

export function initializeApp(authService: AuthService) {
    return (): Promise<any> => {
        return authService.checkUserCredentials().toPromise();
    };
}

@NgModule({
    declarations: [
        AppComponent,
        HeaderComponent,
        MarcSearchComponent,
        MarcComponent,
        DropdownComponent,
        MarcResultsComponent,
        MarcResultComponent,
        HighlightPipe,
        UsersComponent,
        LoginComponent,
        PaginatorComponent
    ],
    imports: [
        BrowserModule,
        AppRoutingModule,
        HttpClientModule,
        FormsModule,
        BrowserAnimationsModule

    ],
    providers: [

        provideAnimationsAsync('noop'),
        {
            provide: APP_INITIALIZER,
            useFactory: initializeApp,
            deps: [AuthService],
            multi: true
        }
    ],
    bootstrap: [AppComponent],
})
export class AppModule { }
