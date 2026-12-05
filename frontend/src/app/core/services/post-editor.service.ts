import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreatePostRequest, Post, UpdatePostRequest } from '../../shared/models/post.model';
import { TmdbPosterRequest } from '../../shared/models/tmdb.model';

/** Escrita e fluxo de publicação. O backend checa as permissões em toda chamada. */
@Injectable({ providedIn: 'root' })
export class PostEditorService {
  private readonly apiUrl = `${environment.apiUrl}/posts/editor`;

  constructor(private http: HttpClient) {}

  write(request: CreatePostRequest): Observable<Post> {
    return this.http.post<Post>(`${this.apiUrl}/write`, request);
  }

  edit(postId: string, request: UpdatePostRequest): Observable<Post> {
    return this.http.put<Post>(`${this.apiUrl}/${postId}`, request);
  }

  publish(postId: string): Observable<Post> {
    return this.http.patch<Post>(`${this.apiUrl}/${postId}/publish`, {});
  }

  unpublish(postId: string): Observable<Post> {
    return this.http.patch<Post>(`${this.apiUrl}/${postId}/unpublish`, {});
  }

  delete(postId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${postId}`);
  }

  /** Pôster por upload (JPEG, PNG ou WebP, até 5 MB). */
  uploadPoster(postId: string, file: File): Observable<Post> {
    const body = new FormData();
    body.append('file', file);
    return this.http.put<Post>(`${this.apiUrl}/${postId}/poster`, body);
  }

  /** Pôster do TMDB: o backend baixa e guarda o arquivo. */
  setTmdbPoster(postId: string, request: TmdbPosterRequest): Observable<Post> {
    return this.http.put<Post>(`${this.apiUrl}/${postId}/poster/tmdb`, request);
  }

  removePoster(postId: string): Observable<Post> {
    return this.http.delete<Post>(`${this.apiUrl}/${postId}/poster`);
  }

  /** Meus rascunhos. */
  viewDrafts(): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.apiUrl}/drafts`);
  }

  /** Rascunhos de todos, aguardando publicação (editor). */
  pending(): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.apiUrl}/pending`);
  }

  /** Post em qualquer status (autor ou editor). */
  get(postId: string): Observable<Post> {
    return this.http.get<Post>(`${this.apiUrl}/${postId}`);
  }
}
