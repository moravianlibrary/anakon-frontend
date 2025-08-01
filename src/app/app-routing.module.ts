import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { MarcComponent } from "./components/marc/marc.component";
import { AuthGuard } from "./auth.guard";
import { UsersComponent } from "./user-management/users/users.component";
import { AuthAdminGuard } from "./admin-auth.guard";
import { LoginComponent } from "./components/login/login.component";
import { MarcTemplatesComponent } from "./components/marc/marc-templates/marc-templates.component";
import { KrameriusComponent } from "./components/kramerius/kramerius.component";
import { StyleComponent } from "./components/style/style.component";
import { KrameriusTemplatesComponent } from "./components/kramerius/kramerius-templates/kramerius-templates.component";
import { MarcHelpComponent } from "./components/marc/marc-help/marc-help.component";
import { KrameriusHelpComponent } from "./components/kramerius/kramerius-help/kramerius-help.component";

const routes: Routes = [
    { path: '', redirectTo: '/marc/search', pathMatch: 'full' },
    { path: 'marc', redirectTo: '/marc/search', pathMatch: 'full' },
    { path: 'marc/search', component: MarcComponent, canActivate: [AuthGuard] },
    { path: 'marc/saved-queries', component: MarcTemplatesComponent, canActivate: [AuthGuard] },
    { path: 'marc/help', component: MarcHelpComponent, canActivate: [AuthGuard] },

    { path: 'kramerius', redirectTo: '/kramerius/search', pathMatch: 'full' },
    { path: 'kramerius/search', component: KrameriusComponent, canActivate: [AuthGuard] },
    { path: 'kramerius/aggregations', component: KrameriusComponent, canActivate: [AuthGuard] },
    { path: 'kramerius/results', component: KrameriusComponent, canActivate: [AuthGuard] },
    { path: 'kramerius/saved-queries', component: KrameriusTemplatesComponent, canActivate: [AuthGuard] },
    { path: 'kramerius/help', component: KrameriusHelpComponent, canActivate: [AuthGuard] },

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