import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { AppComponent } from "./app.component";
import { MarcSearchComponent } from "./components/marc/marc-search/marc-search.component";
import { MarcComponent } from "./components/marc/marc.component";

const routes: Routes = [
    { path: '', redirectTo: '/marc', pathMatch: 'full' },
    { path: 'marc', component: MarcComponent },
];

@NgModule({
    imports: [RouterModule.forRoot(routes)],
    exports: [RouterModule]
})
export class AppRoutingModule { }