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

const routes: Routes = [
    { path: '', component: MarcComponent, canActivate: [AuthGuard] },
    { path: 'marc', component: MarcComponent, canActivate: [AuthGuard] },
    { path: 'marc/search', component: MarcComponent, canActivate: [AuthGuard] },
    { path: 'marc/saved-queries', component: MarcTemplatesComponent, canActivate: [AuthGuard] },
    { path: 'marc/help', component: MarcComponent, canActivate: [AuthGuard] },
    { path: 'kramerius', component: KrameriusComponent, canActivate: [AuthGuard] },
    { path: 'templates', component: MarcTemplatesComponent, canActivate: [AuthGuard] },
    { path: 'users', component: UsersComponent, canActivate: [AuthAdminGuard] },
    { path: 'style', component: StyleComponent, canActivate: [AuthAdminGuard] },
    { path: 'login', component: LoginComponent },

];

@NgModule({
    imports: [RouterModule.forRoot(routes, {
        onSameUrlNavigation: 'reload'
    })],
    exports: [RouterModule]
})
export class AppRoutingModule { }