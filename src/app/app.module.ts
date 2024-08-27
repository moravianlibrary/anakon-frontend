import { NgModule } from "@angular/core";
import { AppComponent } from "./app.component";
import { HeaderComponent } from "./components/header/header.component";
import { BrowserModule } from "@angular/platform-browser";
import { HttpClientModule } from "@angular/common/http";
import { FormsModule } from "@angular/forms";
import { AppRoutingModule } from "./app-routing.module";
import { MarcSearchComponent } from './components/marc/marc-search/marc-search.component';
import { MarcComponent } from './components/marc/marc.component';
import { DropdownComponent } from './components/shared/dropdown/dropdown.component';
import { MarcResultsComponent } from './components/marc/marc-results/marc-results.component';

@NgModule({
    declarations: [
        AppComponent,
        HeaderComponent,
        MarcSearchComponent,
        MarcComponent,
        DropdownComponent,
        MarcResultsComponent
    ],
    imports: [
        BrowserModule,
        AppRoutingModule,
        HttpClientModule,
        FormsModule
    ],
    providers: [
    ],
    bootstrap: [AppComponent],
})
export class AppModule { }
