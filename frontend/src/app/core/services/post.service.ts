import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Post } from '../../shared/models/post.model';
import { Page } from '../../shared/models/page.model';

/** Filtros do acervo. Categorias: qualquer uma. Tags: o post precisa ter todas. Datas: yyyy-MM-dd, inclusivas. */
export interface PostSearch {
  page?: number;
  size?: number;
  categoryIds?: string[];
  tagIds?: string[];
  from?: string | null;
  to?: string | null;
  sort?: 'newest' | 'oldest';
}

/** Leitura pública: só posts publicados. Escrita fica no PostEditorService. */
@Injectable({ providedIn: 'root' })
export class PostService {
  private readonly apiUrl = `${environment.apiUrl}/posts`;

  constructor(private http: HttpClient) {}

  search(filters: PostSearch = {}): Observable<Page<Post>> {
    let params = new HttpParams()
      .set('page', filters.page ?? 0)
      .set('size', filters.size ?? 12)
      .set('sort', filters.sort ?? 'newest');
    if (filters.categoryIds?.length) params = params.set('categoryIds', filters.categoryIds.join(','));
    if (filters.tagIds?.length) params = params.set('tagIds', filters.tagIds.join(','));
    if (filters.from) params = params.set('from', filters.from);
    if (filters.to) params = params.set('to', filters.to);
    return this.http.get<Page<Post>>(this.apiUrl, { params });
  }

  getById(id: string): Observable<Post> {
    return this.http.get<Post>(`${this.apiUrl}/${id}`);
  }
}
