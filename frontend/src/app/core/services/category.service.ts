import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Category } from '../../shared/models/post.model';

export type { Category } from '../../shared/models/post.model';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly apiUrl = `${environment.apiUrl}/categories`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Category[]> {
    return this.http.get<Category[]>(this.apiUrl);
  }

  /** Exige TAXONOMY_MANAGE (editor/admin). */
  create(name: string): Observable<Category> {
    return this.http.post<Category>(this.apiUrl, { name });
  }

  /** Exige TAXONOMY_MANAGE. Recusado (409) se houver posts na categoria. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
