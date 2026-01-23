import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { MarcComponent } from "./components/marc/marc.component";
import { UsersComponent } from "./user-management/users/users.component";
import { AuthAdminGuard } from "./guards/admin-auth.guard";
import { LoginComponent } from "./components/login/login.component";
import { KrameriusComponent } from "./components/kramerius/kramerius.component";
import { StyleComponent } from "./components/style/style.component";
import { MarcHelpComponent } from "./components/marc/marc-help/marc-help.component";
import { KrameriusHelpComponent } from "./components/kramerius/kramerius-help/kramerius-help.component";
import { DtdListComponent } from "./components/dtd/dtd-list/dtd-list.component";
import { DtdTemplateListComponent } from "./components/dtd/dtd-template-list/dtd-template-list.component";
import { DtdTemplateRunComponent } from "./components/dtd/dtd-template-run/dtd-template-run.component";
import { DtdDetailComponent } from "./components/dtd/dtd-detail/dtd-detail.component";
import { KrameriusDiagnosticsComponent } from "./components/kramerius/kramerius-diagnostics/kramerius-diagnostics.component";
import { KrameriusDiagnosticsResultsComponent } from "./components/kramerius/kramerius-diagnostics-results/kramerius-diagnostics-results.component";
import { KrameriusDiagnosticsAggregationsComponent } from "./components/kramerius/kramerius-diagnostics-aggregations/kramerius-diagnostics-aggregations.component";
import { SavedQueriesComponent } from "./components/shared/saved-queries/saved-queries.component";
import { SharedQueryRedirectComponent } from "./components/shared/saved-queries/shared-query-redirect/shared-query-redirect.component";
import { MarcAuthGuard } from "./guards/marc-auth.guard";
import { KrameriusAuthGuard } from "./guards/kramerius-auth.guard";
import { DtdAuthGuard } from "./guards/dtd-auth.guard";
import { LoginAuthGuard } from "./guards/login-auth.guard";
import { AboutComponent } from "./components/about/about.component";

const routes: Routes = [
    { path: '', redirectTo: '/marc/search', pathMatch: 'full' },
    { path: 'marc', redirectTo: '/marc/search', pathMatch: 'full' },
    { path: 'marc/search', component: MarcComponent, canActivate: [MarcAuthGuard] },
    { path: 'marc/help', component: MarcHelpComponent, canActivate: [MarcAuthGuard] },

    { path: 'kramerius', redirectTo: '/kramerius/search', pathMatch: 'full' },
    { path: 'kramerius/search', component: KrameriusComponent, canActivate: [KrameriusAuthGuard] },
    { path: 'kramerius/aggregations', component: KrameriusComponent, canActivate: [KrameriusAuthGuard] },
    { path: 'kramerius/results', component: KrameriusComponent, canActivate: [KrameriusAuthGuard] },
    { path: 'kramerius/help', component: KrameriusHelpComponent, canActivate: [KrameriusAuthGuard] },
    { path: 'kramerius/diagnostics', component: KrameriusDiagnosticsComponent, canActivate: [KrameriusAuthGuard] },
    { path: 'kramerius/diagnostics/aggregations', component: KrameriusDiagnosticsAggregationsComponent, canActivate: [KrameriusAuthGuard] },
    { path: 'kramerius/diagnostics/results', component: KrameriusDiagnosticsResultsComponent, canActivate: [KrameriusAuthGuard] },

    { path: 'kramerius/saved-queries', component: SavedQueriesComponent, data: { type: 'kramerius' }, canActivate: [KrameriusAuthGuard] },
    { path: 'kramerius/history', component: SavedQueriesComponent, data: { type: 'kramerius-history' }, canActivate: [KrameriusAuthGuard] },
    { path: 'marc/saved-queries', component: SavedQueriesComponent, data: { type: 'marc' }, canActivate: [MarcAuthGuard] },
    { path: 'marc/history', component: SavedQueriesComponent, data: { type: 'marc-history' }, canActivate: [MarcAuthGuard] },

    { path: 'dtd', redirectTo: '/dtd/list', pathMatch: 'full' },
    { path: 'dtd/list', component: DtdListComponent, canActivate: [DtdAuthGuard] },
    { path: 'dtd/new', component: DtdTemplateListComponent, canActivate: [DtdAuthGuard] },
    { path: 'dtd/new/:code', component: DtdTemplateRunComponent, canActivate: [DtdAuthGuard] },
    { path: 'dtd/list/:id', component: DtdDetailComponent, canActivate: [DtdAuthGuard] },

    { path: 'q/:id', component: SharedQueryRedirectComponent },

    { path: 'users', component: UsersComponent, canActivate: [AuthAdminGuard] },
    { path: 'style', component: StyleComponent, canActivate: [AuthAdminGuard] },
    { path: 'dev-info', component: AboutComponent, canActivate: [AuthAdminGuard] },
    { path: 'login', component: LoginComponent, canActivate: [LoginAuthGuard] }
];


@NgModule({
    imports: [RouterModule.forRoot(routes, {
        onSameUrlNavigation: 'reload'
    })],
    exports: [RouterModule]
})
export class AppRoutingModule { }