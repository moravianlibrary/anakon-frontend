import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable, catchError, map, of } from "rxjs";
import { CoreApiService } from "./core-api.service";

@Injectable({ providedIn: 'root' })
export class MarcLibrariesService {
  constructor(
    private http: HttpClient,
    private coreApi: CoreApiService
  ) { }

  getLibrariesWithBases(): Observable<{ [library: string]: string[] }> {
    const headers = this.coreApi.authHeader;

    const body = {
      size: 0,
      aggs: {
        libraries: {
          terms: {
            field: 'library.keyword',
            size: 100
          },
          aggs: {
            bases: {
              terms: {
                field: 'base.keyword',
                size: 100
              }
            }
          }
        }
      }
    };

    return this.http.post<any>(`${this.coreApi.baseUrl}/search`, body, { headers }).pipe(
      map((response: any) => {
        const librariesWithBases: { [library: string]: string[] } = {};
        response.aggregations.libraries.buckets.forEach((libraryBucket: any) => {
          librariesWithBases[libraryBucket.key] = libraryBucket.bases.buckets.map((baseBucket: any) => baseBucket.key);
        });
        return librariesWithBases;
      }),
      catchError(error => {
        console.error('Chyba při načítání knihoven a bází z agregace:', error);
        return of({});
      })
    );
  }
}
