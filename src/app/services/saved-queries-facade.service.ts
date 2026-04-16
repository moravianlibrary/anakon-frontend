import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map, switchMap, tap } from 'rxjs';
import { SaveQueryService } from './save-query.service';
import { MARCQuery } from '../models/marc-query.model';
import { KrameriusQuery } from '../models/kramerius-query.model';

export type QueryType = 'marc' | 'kramerius' | 'marc-history' | 'kramerius-history';
export interface PersistedQuery<T> {
  id: string;
  created: string;
  lastModified: string;
  type: QueryType;
  label: string;
  query: T;
}

@Injectable({ providedIn: 'root' })
export class SavedQueriesFacade {
  private all$ = new BehaviorSubject<PersistedQuery<any>[]>([]);
  public loaded$ = new BehaviorSubject<boolean>(false);

  constructor(private repo: SaveQueryService) { }

  load(): Observable<PersistedQuery<any>[]> {
    return this.repo.getSavedQueries().pipe(
      map(list => list as PersistedQuery<any>[]),
      tap(list => { this.all$.next(list); this.loaded$.next(true); })
    );
  }

  savedQueries$(type: QueryType): Observable<PersistedQuery<any>[]> {
    return this.all$.pipe(map(all => all.filter(q => q.type === type)));
  }

  save<T extends MARCQuery | KrameriusQuery>(label: string, type: QueryType, query: T): Observable<PersistedQuery<T>> {
    return this.repo.saveQuery(label, type, query).pipe(
      switchMap((res: any) => this.load().pipe(
        map(list => {
          if (res && res.id) {
            return list.find(q => q.id === res.id) as PersistedQuery<T>;
          }
          const matches = list.filter(q => q.type === type && q.label === label);
          matches.sort((a, b) => new Date(b.lastModified || b.created).getTime() - new Date(a.lastModified || a.created).getTime());
          return matches[0] as PersistedQuery<T>;
        })
      ))
    );
  }

  update<T extends MARCQuery | KrameriusQuery>(id: string, label: string, type: QueryType, query: T): Observable<PersistedQuery<T>> {
    return this.repo.updateQuery(id, label, type, query).pipe(
      switchMap(() => this.load().pipe(
        map(list => list.find(q => q.id === id) as PersistedQuery<T>)
      ))
    );
  }

  delete(id: string) {
    return this.repo.deleteQuery(id).pipe(
      switchMap(() => this.load())
    );
  }

  selectById<T>(type: QueryType, id: string): Observable<PersistedQuery<T> | undefined> {
    return this.savedQueries$(type).pipe(
      map(list => list.find(q => q.id === id) as PersistedQuery<T> | undefined)
    );
  }
}
