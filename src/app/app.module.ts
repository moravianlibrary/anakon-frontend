import { APP_INITIALIZER, NgModule } from "@angular/core";
import { AppComponent } from "./app.component";
import { BrowserModule, DomSanitizer } from "@angular/platform-browser";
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
import { SnackBarComponent } from './components/shared/snack-bar/snack-bar.component';
import { KrameriusComponent } from './components/kramerius/kramerius.component';
import { DateDropdownComponent } from './components/shared/dropdowns/date-dropdown/date-dropdown.component';
import { FormatNumberPipe } from "./pipes/format-number.pipe";
import { KrameriusResultsComponent } from './components/kramerius/kramerius-results/kramerius-results.component';
import { KrameriusResultComponent } from './components/kramerius/kramerius-result/kramerius-result.component';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { AutocompleterComponent } from './components/kramerius/autocompleter/kr-autocompleter.component';
import { CacheInterceptor } from "./interceptors/cache.interceptor";
import { MarcAutocompleterComponent } from './components/marc/marc-autocompleter/marc-autocompleter.component';
import { EnvironmentService } from './services/environment.service';
import { TranslateHttpLoader } from "@ngx-translate/http-loader";
import { TranslateLoader, TranslateModule } from "@ngx-translate/core";
import { KrameriusSearchComponent } from './components/kramerius/kramerius-search/kramerius-search.component';
import { KrameriusAggregationsComponent } from './components/kramerius/kramerius-aggregations/kramerius-aggregations.component';
import { MatIconModule, MatIconRegistry } from '@angular/material/icon';
import { MenuLeftComponent } from './components/menu-left/menu-left.component';
import { InputDropdownComponent } from './components/shared/dropdowns/input-dropdown/input-dropdown.component';
import { MarcHelpComponent } from './components/marc/marc-help/marc-help.component';
import { KrameriusHelpComponent } from './components/kramerius/kramerius-help/kramerius-help.component';
import { KrameriusAggsDoubleComponent } from './components/kramerius/kramerius-aggs-double/kramerius-aggs-double.component';
import { UserDropdownComponent } from './components/shared/dropdowns/user-dropdown/user-dropdown.component';
import { DtdListComponent } from './components/dtd/dtd-list/dtd-list.component';
import { DtdTemplateListComponent } from './components/dtd/dtd-template-list/dtd-template-list.component';
import { DtdTemplateRunComponent } from './components/dtd/dtd-template-run/dtd-template-run.component';
import { DtdDetailComponent } from './components/dtd/dtd-detail/dtd-detail.component';
import { ToggleComponent } from './components/shared/toggle/toggle.component';
import { KrameriusDiagnosticsComponent } from "./components/kramerius/kramerius-diagnostics/kramerius-diagnostics.component";
import { KrameriusDiagnosticsResultsComponent } from './components/kramerius/kramerius-diagnostics-results/kramerius-diagnostics-results.component';
import { KrameriusDiagnosticsAggregationsComponent } from './components/kramerius/kramerius-diagnostics-aggregations/kramerius-diagnostics-aggregations.component';
import { SavedQueriesComponent } from './components/shared/saved-queries/saved-queries.component';
import { SmartTooltipPanelComponent } from './components/shared/smart-tooltip/smart-tooltip-panel/smart-tooltip-panel.component';
import { OverlayModule } from "@angular/cdk/overlay";
import { SmartTooltipDirective } from "./components/shared/smart-tooltip/smart-tooltip.directive";
import { SharedQueryRedirectComponent } from './components/shared/saved-queries/shared-query-redirect/shared-query-redirect.component';
import { CommonModule } from "@angular/common";
import { TextInputComponent } from './components/shared/text-input/text-input.component';
import { AboutComponent } from './components/about/about.component';
import { TitleCodeDropdownComponent } from './components/shared/dropdowns/title-code-dropdown/title-code-dropdown.component';
import { MultiToggleDropdownComponent } from "./components/shared/dropdowns/multi-toggle-dropdown/multi-toggle-dropdown.component";
import { UserComponent } from './user-management/user/user.component';
import { CsvRowDetailComponent } from './components/dtd/dtd-detail/csv-row-detail/csv-row-detail.component';
import { SpecialKeyboardComponent } from './components/shared/special-keyboard/special-keyboard.component';
import { SavedQueryPreviewComponent } from "./components/shared/saved-queries/saved-query-preview/saved-query-preview.component";

export function initializeApp(envService: EnvironmentService, authService: AuthService): () => Promise<any> {
    return async () => {
        await envService.load();
        return authService.checkUserCredentials().toPromise();
    };
}

export function createTranslateLoader(http: HttpClient) {
    return new TranslateHttpLoader(http, './assets/i18n/', '.json?v1.1.8');
}

export function initializeIcons(
    iconRegistry: MatIconRegistry,
    sanitizer: DomSanitizer
): () => void {
    return () => {
        const icons = [
            'add-square',
            'add',
            'arrow-down',
            'arrow-down-1',
            'arrow-left-1',
            'arrow-left',
            'arrow-right-1',
            'arrow-up-1',
            'arrow-up',
            'cancel',
            'clock-1',
            'code-1',
            'collapse',
            'copy',
            'directbox-receive',
            'download',
            'edit',
            'edit-2',
            'element-3',
            'equals',
            'expand',
            'export-3',
            'filter-edit',
            'flag',
            'flash-1',
            'flash-circle',
            'flash-slash',
            'flash',
            'check',
            'checkbox-empty',
            'checkbox',
            'logout',
            'merge',
            'more-horizontal',
            'not-equals',
            'play',
            'profile-2user',
            'question',
            'radar',
            'row-vertical',
            'search-history',
            'search-normal-1',
            'search-normal',
            'search-status',
            'send-2',
            'split',
            'stop',
            'text',
            'tick-circle',
            'timer-start',
            'trash',
            'x',
            'grid-6',
            'document-text',
            'eye',
            'eye-slash',
            'minus-square',
            'rotate-left',
            'setting-4'
        ];

        icons.forEach((name) => {
            iconRegistry.addSvgIcon(
                name,
                sanitizer.bypassSecurityTrustResourceUrl(`assets/icons/${name}.svg`)
            );
        });
    };
}

@NgModule({
    declarations: [
        AppComponent,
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
        SnackBarComponent,
        KrameriusComponent,
        DateDropdownComponent,
        FormatNumberPipe,
        KrameriusResultsComponent,
        KrameriusResultComponent,
        AutocompleterComponent,
        MarcAutocompleterComponent,
        KrameriusSearchComponent,
        KrameriusAggregationsComponent,
        MenuLeftComponent,
        InputDropdownComponent,
        MarcHelpComponent,
        KrameriusHelpComponent,
        KrameriusAggsDoubleComponent,
        UserDropdownComponent,
        DtdListComponent,
        DtdTemplateListComponent,
        DtdTemplateRunComponent,
        DtdDetailComponent,
        ToggleComponent,
        KrameriusDiagnosticsComponent,
        KrameriusDiagnosticsResultsComponent,
        KrameriusDiagnosticsAggregationsComponent,
        SavedQueriesComponent,
        SmartTooltipPanelComponent,
        SmartTooltipDirective,
        SharedQueryRedirectComponent,
        TextInputComponent,
        AboutComponent,
        TitleCodeDropdownComponent,
        MultiToggleDropdownComponent,
        UserComponent,
        CsvRowDetailComponent,
        SpecialKeyboardComponent,
        SavedQueryPreviewComponent
    ],
    imports: [
        BrowserModule,
        CommonModule,
        AppRoutingModule,
        MatIconModule,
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
        OverlayModule
    ],
    exports: [
        SmartTooltipDirective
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
        },
        {
            provide: APP_INITIALIZER,
            useFactory: initializeIcons,
            deps: [MatIconRegistry, DomSanitizer],
            multi: true,
        },

    ],
    bootstrap: [AppComponent],
})
export class AppModule { }
