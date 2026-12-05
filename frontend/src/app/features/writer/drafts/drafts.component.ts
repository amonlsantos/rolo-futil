import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PostEditorService } from '../../../core/services/post-editor.service';
import { PostCardComponent } from '../../../shared/components/public/post-card/post-card.component';
import { Post } from '../../../shared/models/post.model';

@Component({
  selector: 'app-drafts',
  standalone: true,
  imports: [PostCardComponent, RouterLink],
  template: `
    <div class="page-header">
      <div>
        <h4>Meus rascunhos</h4>
        <p class="hint">Posts salvos sem publicar. Publique em <a routerLink="/editor/posts">Posts</a>.</p>
      </div>
      <a routerLink="/writer/create" class="button button-primary">Novo post</a>
    </div>

    @if (error()) {
      <p class="error-text">{{ error() }}</p>
    }

    @if (drafts().length) {
      <div class="posts-grid">
        @for (post of drafts(); track post.id) {
          <app-post-card [post]="post" />
        }
      </div>
    } @else if (!loading()) {
      <p class="empty-text">Nenhum rascunho ainda.</p>
    }
  `,
  styles: [`
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 2rem; margin-bottom: 2.4rem; flex-wrap: wrap; }
    .page-header h4 { margin-bottom: 0.4rem; }
    .page-header .button { margin: 0; }
    .hint { color: var(--color-muted); margin: 0; }
    .posts-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 2rem; }
  `]
})
export class DraftsComponent implements OnInit {
  protected readonly drafts = signal<Post[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  constructor(private postEditor: PostEditorService) {}

  ngOnInit(): void {
    this.postEditor.viewDrafts().subscribe({
      next: drafts => { this.drafts.set(drafts); this.loading.set(false); },
      error: () => { this.error.set('Não foi possível carregar os rascunhos.'); this.loading.set(false); }
    });
  }
}
