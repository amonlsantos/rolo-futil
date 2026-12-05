import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Tag } from '../../shared/models/post.model';

export type { Tag } from '../../shared/models/post.model';

@Injectable({ providedIn: 'root' })
export class TagService {
  private readonly apiUrl = `${environment.apiUrl}/tags`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Tag[]> {
    return this.http.get<Tag[]>(this.apiUrl);
  }

  /** Cria várias de uma vez (até 10). Exige TAXONOMY_MANAGE. */
  create(names: string[]): Observable<Tag[]> {
    return this.http.post<Tag[]>(this.apiUrl, { names });
  }

  /** Exige TAXONOMY_MANAGE. Recusado (409) se houver posts com a tag. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
