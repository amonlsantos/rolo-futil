import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TmdbSearchResult, TmdbShowSeasons } from '../../shared/models/tmdb.model';

/** Busca no TMDB (via backend, que guarda a chave). */
@Injectable({ providedIn: 'root' })
export class TmdbService {
  private readonly apiUrl = `${environment.apiUrl}/tmdb`;

  constructor(private http: HttpClient) {}

  search(query: string, type: 'movie' | 'tv'): Observable<TmdbSearchResult[]> {
    const params = new HttpParams().set('query', query).set('type', type);
    return this.http.get<TmdbSearchResult[]>(`${this.apiUrl}/search`, { params });
  }

  seasons(tvId: number): Observable<TmdbShowSeasons> {
    return this.http.get<TmdbShowSeasons>(`${this.apiUrl}/tv/${tvId}/seasons`);
  }
}
