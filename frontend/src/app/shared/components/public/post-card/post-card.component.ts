import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe, SlicePipe } from '@angular/common';
import { Post } from '../../../models/post.model';
import { PostStatus } from '../../../models/post-status.enum';

/**
 * Card de post. Ações (botões) podem ser projetadas: <app-post-card [post]="p">...botões...</app-post-card>
 * Só posts publicados têm link (a página pública não mostra rascunhos).
 */
@Component({
  selector: 'app-post-card',
  standalone: true,
  imports: [RouterLink, SlicePipe, DatePipe],
  template: `
    <article class="post-card" [class.draft]="post.status === PostStatus.DRAFT">
      <div class="poster">
        @if (post.posterThumbUrl) {
          <img [src]="post.posterThumbUrl" [alt]="'Pôster de ' + post.title" loading="lazy" width="300" height="450">
        } @else {
          <span class="poster-empty" aria-hidden="true">r</span>
        }
      </div>
      <div class="post-body">
      <div class="post-top">
        @if (post.sequenceNumber) {
          <span class="roll">Rolo #{{ post.sequenceNumber }}</span>
        } @else {
          <span class="roll roll-none">sem número</span>
        }
        @if (post.status === PostStatus.DRAFT) {
          <span class="status-badge draft">Rascunho</span>
        }
      </div>

      <h5 class="post-title">
        @if (post.status === PostStatus.PUBLISHED) {
          <a [routerLink]="['/posts', post.id]">{{ post.title }}</a>
        } @else {
          {{ post.title }}
        }
      </h5>
      <p class="post-excerpt">{{ post.content | slice:0:150 }}{{ post.content.length > 150 ? '…' : '' }}</p>

      <div class="post-meta">
        <span>{{ post.category.name }}</span>
        <span>{{ (post.publishedAt ?? post.updatedAt) | date:'mediumDate' }}</span>
      </div>

      <div class="post-actions"><ng-content /></div>
      </div>
    </article>
  `,
  styles: [`
    .post-card { background: var(--bg-secondary); border: 1px solid var(--bg-tertiary); border-radius: 4px; padding: 1.6rem; display: flex; gap: 1.6rem; height: 100%; }
    .poster { flex: 0 0 9rem; }
    .poster img, .poster-empty { display: block; width: 9rem; height: auto; aspect-ratio: 2 / 3; object-fit: cover; border-radius: 3px; background: var(--bg-tertiary); }
    .poster-empty { display: flex; align-items: center; justify-content: center; font-family: Fraunces, serif; font-weight: 900; font-size: 3.6rem; color: var(--color-muted); opacity: 0.5; }
    .post-body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .post-card.draft { border-left: 3px solid var(--draft-accent); }
    .post-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.8rem; }
    .roll { font-size: 1.2rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color); }
    .roll-none { color: var(--color-muted); font-weight: 400; text-transform: none; letter-spacing: 0; font-style: italic; }
    .post-title { margin-bottom: 1rem; }
    .post-excerpt { flex: 1; }
    .post-meta { display: flex; justify-content: space-between; align-items: center; color: var(--color-muted); font-size: 1.3rem; }
    .status-badge { display: inline-block; padding: 0.2rem 0.6rem; border-radius: 4px; font-size: 1.2rem; color: var(--badge-text); }
    .status-badge.draft { background: var(--badge-draft-bg); }
    .post-actions:empty { display: none; }
    .post-actions { display: flex; flex-wrap: wrap; gap: 0.8rem; margin-top: 1.6rem; padding-top: 1.6rem; border-top: 1px solid var(--bg-tertiary); }
    .post-actions ::ng-deep button, .post-actions ::ng-deep .button { margin: 0; height: 3.4rem; line-height: 3.4rem; padding: 0 1.6rem; }
  `]
})
export class PostCardComponent {
  @Input({ required: true }) post!: Post;
  protected readonly PostStatus = PostStatus;
}
