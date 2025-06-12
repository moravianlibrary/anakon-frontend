import { APP_INITIALIZER, NgModule } from "@angular/core";
import { AppComponent } from "./app.component";
import { HeaderComponent } from "./components/header/header.component";
import { BrowserModule } from "@angular/platform-browser";
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HTTP_INTERCEPTORS, HttpClient, HttpClientModule } from "@angular/common/http";
import { FormsModule } from "@angular/forms";
import { AppRoutingModule } from "./app-routing.module";
import { MarcSearchComponent } from './components/marc/marc-search/marc-search.component';
import { MarcComponent } from './components/marc/marc.component';
import { DropdownComponent } from './components/shared/dropdowns/dropdown/dropdown.component';
import { MarcResultsComponent } from './components/marc/marc-results/marc-results.component';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MarcResultComponent } from './components/marc/marc-result/marc-result.component';
import { HighlightPipe } from "./pipes/highlight.pipe";
import { UsersComponent } from './user-management/users/users.component';
import { LoginComponent } from './components/login/login.component';
import { AuthService } from "./services/auth.service";
import { PaginatorComponent } from './components/shared/paginator/paginator.component';
import { LoaderComponent } from './components/shared/loader/loader.component';
import { StructuredDropdownComponent } from './components/shared/dropdowns/structured-dropdown/structured-dropdown.component';
import { MarcQueryDropdownComponent } from './components/shared/dropdowns/marc-query-dropdown/marc-query-dropdown.component';
import { AddFieldDropdownComponent } from './components/shared/dropdowns/add-field-dropdown/add-field-dropdown.component';
import { MarcTemplatesComponent } from './components/marc/marc-templates/marc-templates.component';
import { SnackBarComponent } from './components/shared/snack-bar/snack-bar.component';
import { KrameriusComponent } from './components/kramerius/kramerius.component';
import { FilterDropdownComponent } from './components/shared/dropdowns/filter-dropdown/filter-dropdown.component';
import { DateDropdownComponent } from './components/shared/dropdowns/date-dropdown/date-dropdown.component';
import { FormatNumberPipe } from "./pipes/format-number.pipe";
import { KrameriusResultsComponent } from './components/kramerius/kramerius-results/kramerius-results.component';
import { KrameriusResultComponent } from './components/kramerius/kramerius-result/kramerius-result.component';
import { NumberInputDropdownComponent } from './components/shared/dropdowns/number-input-dropdown/number-input-dropdown.component';
import { SubfieldDropdownComponent } from './components/shared/dropdowns/subfield-dropdown/subfield-dropdown.component';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { RadioDropdownComponent } from './components/shared/dropdowns/radio-dropdown/radio-dropdown.component';
import { AutocompleterComponent } from './components/kramerius/autocompleter/kr-autocompleter.component';
import { KrameriusDropdownComponent } from './components/shared/dropdowns/kramerius-dropdown/kramerius-dropdown.component';
import { CacheInterceptor } from "./interceptors/cache.interceptor";
import { MarcAutocompleterComponent } from './components/marc/marc-autocompleter/marc-autocompleter.component';
import { EnvironmentService } from './services/environment.service';
import { TranslateHttpLoader } from "@ngx-translate/http-loader";
import { TranslateLoader, TranslateModule } from "@ngx-translate/core";
import { KrameriusSearchComponent } from './components/kramerius/kramerius-search/kramerius-search.component';
import { KrameriusAggregationsComponent } from './components/kramerius/kramerius-aggregations/kramerius-aggregations.component';

export function initializeApp(envService: EnvironmentService, authService: AuthService): () => Promise<any> {
    return async () => {
        await envService.load();
        return authService.checkUserCredentials().toPromise();
    };
}

export function createTranslateLoader(http: HttpClient) {
    return new TranslateHttpLoader(http, './assets/i18n/', '.json?v1.1.1');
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
        PaginatorComponent,
        LoaderComponent,
        StructuredDropdownComponent,
        MarcQueryDropdownComponent,
        AddFieldDropdownComponent,
        MarcTemplatesComponent,
        SnackBarComponent,
        KrameriusComponent,
        FilterDropdownComponent,
        DateDropdownComponent,
        FormatNumberPipe,
        KrameriusResultsComponent,
        KrameriusResultComponent,
        NumberInputDropdownComponent,
        SubfieldDropdownComponent,
        RadioDropdownComponent,
        AutocompleterComponent,
        KrameriusDropdownComponent,
        MarcAutocompleterComponent,
        KrameriusSearchComponent,
        KrameriusAggregationsComponent
    ],
    imports: [
        BrowserModule,
        AppRoutingModule,
        HttpClientModule,
        FormsModule,
        BrowserAnimationsModule,
        ScrollingModule,
        TranslateModule.forRoot({
            loader: {
                provide: TranslateLoader,
                useFactory: (createTranslateLoader),
                deps: [HttpClient]
            }
        }),
    ],
    providers: [

        provideAnimationsAsync('noop'),
        {
            provide: APP_INITIALIZER,
            useFactory: initializeApp,
            deps: [EnvironmentService, AuthService],
            multi: true
        },
        {
            provide: HTTP_INTERCEPTORS,
            useClass: CacheInterceptor,
            multi: true
        }

    ],
    bootstrap: [AppComponent],
})
export class AppModule { }
