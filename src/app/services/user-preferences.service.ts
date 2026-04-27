import { Injectable } from '@angular/core';
import { LocalStorage } from '../utils/local-storage.service';

@Injectable({
    providedIn: 'root'
})
export class UserPreferencesService {
    private readonly CSV_DELIMITER_KEY = 'csv_delimiter';

    getCsvDelimiter(): string {
        return LocalStorage.getStringProperty(this.CSV_DELIMITER_KEY, ',');
    }

    setCsvDelimiter(delimiter: string): void {
        LocalStorage.setStringProperty(this.CSV_DELIMITER_KEY, delimiter);
    }
}