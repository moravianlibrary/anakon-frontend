import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { MarcComponent } from "./components/marc/marc.component";
import { AuthGuard } from "./auth.guard";
import { UsersComponent } from "./user-management/users/users.component";
import { AuthAdminGuard } from "./admin-auth.guard";
import { LoginComponent } from "./components/login/login.component";
import { KrameriusComponent } from "./components/kramerius/kramerius.component";
import { StyleComponent } from "./components/style/style.component";
import { MarcHelpComponent } from "./components/marc/marc-help/marc-help.component";
import { KrameriusHelpComponent } from "./components/kramerius/kramerius-help/kramerius-help.component";
import { DtdListComponent } from "./components/dtd/dtd-list/dtd-list.component";
import { DtdTemplateListComponent } from "./components/dtd/dtd-template-list/dtd-template-list.component";
import { DtdTemplateRunComponent } from "./components/dtd/dtd-template-run/dtd-template-run.component";
import { DtdDetailComponent } from "./components/dtd/dtd-detail/dtd-detail.component";
import { DtdOutputComponent } from "./components/dtd/dtd-output/dtd-output.component";
import { KrameriusDiagnosticsComponent } from "./components/kramerius/kramerius-diagnostics/kramerius-diagnostics.component";
import { KrameriusDiagnosticsResultsComponent } from "./components/kramerius/kramerius-diagnostics-results/kramerius-diagnostics-results.component";
import { KrameriusDiagnosticsAggregationsComponent } from "./components/kramerius/kramerius-diagnostics-aggregations/kramerius-diagnostics-aggregations.component";
import { SavedQueriesComponent } from "./components/shared/saved-queries/saved-queries.component";
import { SharedQueryRedirectComponent } from "./components/shared/saved-queries/shared-query-redirect/shared-query-redirect.component";

const routes: Routes = [
    { path: '', redirectTo: '/marc/search', pathMatch: 'full' },
    { path: 'marc', redirectTo: '/marc/search', pathMatch: 'full' },
    { path: 'marc/search', component: MarcComponent, canActivate: [AuthGuard] },
    { path: 'marc/help', component: MarcHelpComponent, canActivate: [AuthGuard] },

    { path: 'kramerius', redirectTo: '/kramerius/search', pathMatch: 'full' },
    { path: 'kramerius/search', component: KrameriusComponent, canActivate: [AuthGuard] },
    { path: 'kramerius/aggregations', component: KrameriusComponent, canActivate: [AuthGuard] },
    { path: 'kramerius/results', component: KrameriusComponent, canActivate: [AuthGuard] },
    { path: 'kramerius/help', component: KrameriusHelpComponent, canActivate: [AuthGuard] },
    { path: 'kramerius/diagnostics', component: KrameriusDiagnosticsComponent, canActivate: [AuthGuard] },
    { path: 'kramerius/diagnostics/aggregations', component: KrameriusDiagnosticsAggregationsComponent, canActivate: [AuthGuard] },
    { path: 'kramerius/diagnostics/results', component: KrameriusDiagnosticsResultsComponent },

    { path: 'kramerius/saved-queries', component: SavedQueriesComponent, data: { type: 'kramerius' }, canActivate: [AuthGuard] },
    { path: 'marc/saved-queries', component: SavedQueriesComponent, data: { type: 'marc' }, canActivate: [AuthGuard] },

    { path: 'dtd', redirectTo: '/dtd/list', pathMatch: 'full' },
    { path: 'dtd/list', component: DtdListComponent },
    { path: 'dtd/new', component: DtdTemplateListComponent },
    { path: 'dtd/new/:code', component: DtdTemplateRunComponent },
    { path: 'dtd/list/:id', component: DtdDetailComponent },
    { path: 'dtd/list/output/:id', component: DtdOutputComponent },

    { path: 'q/:id', component: SharedQueryRedirectComponent },

    { path: 'users', component: UsersComponent, canActivate: [AuthAdminGuard] },
    { path: 'style', component: StyleComponent, canActivate: [AuthAdminGuard] },
    { path: 'login', component: LoginComponent }
];


@NgModule({
    imports: [RouterModule.forRoot(routes, {
        onSameUrlNavigation: 'reload'
    })],
    exports: [RouterModule]
})
export class AppRoutingModule { }