import { Component, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, Observable } from 'rxjs';
import { PostService } from '../../../core/services/post.service';
import { PostEditorService } from '../../../core/services/post-editor.service';
import { AuthService } from '../../../core/auth/auth.service';
import { PostCardComponent } from '../../../shared/components/public/post-card/post-card.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { Post } from '../../../shared/models/post.model';
import { Permission } from '../../../shared/models/permission.enum';

const PUBLISHED_PAGE_SIZE = 12;

@Component({
  selector: 'app-all-posts',
  standalone: true,
  imports: [PostCardComponent, PaginationComponent],
  template: `
    <h4>Publicação</h4>

    @if (message(); as m) {
      <p class="message" [class.error]="m.error">{{ m.text }}</p>
    }

    <section class="section-block">
      <h5>Aguardando publicação <span class="count">{{ pending().length }}</span></h5>
      <p class="hint">Publicar dá ao post o próximo número de rolo. Se ele já foi publicado antes, mantém o número.</p>
      @if (pending().length) {
        <div class="posts-grid">
          @for (post of pending(); track post.id) {
            <app-post-card [post]="post">
              <span class="author">por {{ post.author.name }}</span>
              <button type="button" class="button-primary" (click)="publish(post)" [disabled]="busy()">Publicar</button>
              @if (canDelete) {
                <button type="button" class="button-danger" (click)="remove(post)" [disabled]="busy()">Excluir</button>
              }
            </app-post-card>
          }
        </div>
      } @else if (!loading()) {
        <p class="empty-text">Nenhum rascunho na fila.</p>
      }
    </section>

    <section class="section-block">
      <h5>Publicados <span class="count">{{ publishedTotal() }}</span></h5>
      @if (published().length) {
        <div class="posts-grid">
          @for (post of published(); track post.id) {
            <app-post-card [post]="post">
              <span class="author">por {{ post.author.name }}</span>
              <button type="button" class="button" (click)="unpublish(post)" [disabled]="busy()">Despublicar</button>
              @if (canDelete) {
                <button type="button" class="button-danger" (click)="remove(post)" [disabled]="busy()">Excluir</button>
              }
            </app-post-card>
          }
        </div>
        <app-pagination [page]="publishedPage()" [totalPages]="publishedPages()" (pageChange)="loadPublished($event)" />
      } @else if (!loading()) {
        <p class="empty-text">Nenhum post publicado.</p>
      }
    </section>
  `,
  styles: [`
    .section-block { margin-bottom: 4rem; }
    .section-block h5 { margin-bottom: 0.4rem; display: flex; align-items: center; gap: 0.8rem; }
    .count { font-size: 1.2rem; font-weight: 700; padding: 0.1rem 0.8rem; border-radius: 999px; background: var(--bg-tertiary); color: var(--color-display); }
    .hint { color: var(--color-muted); margin-bottom: 2rem; }
    .section-block > .posts-grid, .section-block > .empty-text { margin-top: 1.6rem; }
    .posts-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 2rem; }
    .author { flex: 1 1 100%; color: var(--color-muted); font-size: 1.3rem; }
    .message { padding: 1rem 1.4rem; border-radius: 4px; border: 1px solid var(--color); }
    .message.error { border-color: var(--danger); color: var(--danger); }
  `]
})
export class AllPostsComponent implements OnInit {
  protected readonly pending = signal<Post[]>([]);
  protected readonly published = signal<Post[]>([]);
  protected readonly publishedPage = signal(0);
  protected readonly publishedPages = signal(0);
  protected readonly publishedTotal = signal(0);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly message = signal<{ text: string; error: boolean } | null>(null);
  protected readonly canDelete: boolean;

  constructor(private postService: PostService, private postEditor: PostEditorService, auth: AuthService) {
    this.canDelete = auth.hasPermission(Permission.POST_DELETE);
  }

  ngOnInit(): void {
    this.load();
  }

  protected publish(post: Post): void {
    this.run(this.postEditor.publish(post.id), p => `"${p?.title}" publicado como Rolo #${p?.sequenceNumber}.`);
  }

  protected unpublish(post: Post): void {
    this.run(this.postEditor.unpublish(post.id), () => `"${post.title}" voltou para rascunho (mantém o Rolo #${post.sequenceNumber}).`);
  }

  protected remove(post: Post): void {
    const label = post.sequenceNumber ? `o Rolo #${post.sequenceNumber} "${post.title}"` : `"${post.title}"`;
    if (!confirm(`Excluir ${label}? Isso não pode ser desfeito e o número não será reaproveitado.`)) return;
    this.run(this.postEditor.delete(post.id), () => `"${post.title}" excluído.`);
  }

  protected loadPublished(page: number): void {
    this.publishedPage.set(page);
    this.busy.set(true);
    this.load();
  }

  private run<T>(request: Observable<T>, success: (result: T) => string): void {
    this.busy.set(true);
    this.message.set(null);
    request.subscribe({
      next: result => {
        this.message.set({ text: success(result), error: false });
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.message.set({ text: err.error?.message ?? 'Erro ao atualizar o post.', error: true });
        this.busy.set(false);
      }
    });
  }

  private load(): void {
    forkJoin({ pending: this.postEditor.pending(), published: this.postService.search({ page: this.publishedPage(), size: PUBLISHED_PAGE_SIZE }) }).subscribe({
      next: ({ pending, published }) => {
        this.pending.set(pending);
        // Excluiu o último item da última página: volta uma página
        if (!published.content.length && published.page > 0) {
          this.publishedPage.set(published.page - 1);
          this.load();
          return;
        }
        this.published.set(published.content);
        this.publishedPage.set(published.page);
        this.publishedPages.set(published.totalPages);
        this.publishedTotal.set(published.totalElements);
        this.loading.set(false);
        this.busy.set(false);
      },
      error: () => {
        this.message.set({ text: 'Não foi possível carregar os posts.', error: true });
        this.loading.set(false);
        this.busy.set(false);
      }
    });
  }
}
