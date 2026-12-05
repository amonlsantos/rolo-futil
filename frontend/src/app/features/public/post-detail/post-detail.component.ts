import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { PostService } from '../../../core/services/post.service';
import { Post } from '../../../shared/models/post.model';

@Component({
  selector: 'app-post-detail',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <article class="post">
      <p class="back"><a routerLink="/posts">&larr; Todos os rolos</a></p>

      @if (post(); as p) {
        <header class="post-header" [class.with-poster]="p.posterUrl">
          @if (p.posterUrl) {
            <img class="poster" [src]="p.posterUrl" [alt]="'Pôster de ' + p.title" width="780" height="1170">
          }
          <div class="post-heading">
          @if (p.sequenceNumber) {
            <span class="roll">Rolo #{{ p.sequenceNumber }}</span>
          }
          <h2 class="post-title">{{ p.title }}</h2>
          <p class="post-meta">
            {{ p.author.name }} · {{ p.publishedAt | date:'longDate' }} · <a routerLink="/posts" [queryParams]="{ categorias: p.category.id }">{{ p.category.name }}</a>
            @if (p.readingTime) { · {{ p.readingTime }} min de leitura }
          </p>
          @if (p.tags.length) {
            <ul class="tags">
              @for (tag of p.tags; track tag.id) { <li><a routerLink="/posts" [queryParams]="{ tags: tag.id }">{{ tag.name }}</a></li> }
            </ul>
          }
          </div>
        </header>
        <div class="post-content">{{ p.content }}</div>
      } @else if (notFound()) {
        <p class="empty-text">Esse rolo não existe (ou ainda não foi publicado).</p>
      }
    </article>
  `,
  styles: [`
    .post { max-width: 72rem; margin: 0 auto; padding-bottom: 4rem; }
    .back { margin-bottom: 3rem; }
    .roll { font-size: 1.3rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--color); }
    .post-title { margin: 0.6rem 0 1rem; }
    .post-meta { color: var(--color-muted); margin-bottom: 1.2rem; }
    .tags { list-style: none; display: flex; flex-wrap: wrap; gap: 0.6rem; margin: 0 0 3rem; padding: 0; }
    .tags li { margin: 0; padding: 0.2rem 1rem; border-radius: 999px; background: var(--bg-tertiary); color: var(--color-display); font-size: 1.2rem; }
    .tags a { color: inherit; text-decoration: none; }
    .tags li:hover { background: var(--accent-bg); color: var(--on-accent); }
    .post-header { border-bottom: 1px solid var(--bg-tertiary); margin-bottom: 3rem; }
    .post-header.with-poster { display: flex; gap: 3rem; align-items: flex-end; padding-bottom: 2.4rem; }
    .poster { width: 22rem; height: auto; aspect-ratio: 2 / 3; object-fit: cover; border-radius: 4px; flex: 0 0 22rem; box-shadow: 0 8px 24px rgba(0,0,0,.25); }
    .post-heading { min-width: 0; }
    .post-header.with-poster .tags { margin-bottom: 0; }
    @media (max-width: 600px) { .post-header.with-poster { flex-direction: column; align-items: flex-start; } .poster { width: 60%; flex-basis: auto; } }
    .post-content { white-space: pre-line; line-height: 1.8; font-size: 1.6rem; }
  `]
})
export class PostDetailComponent implements OnInit {
  protected readonly post = signal<Post | null>(null);
  protected readonly notFound = signal(false);

  constructor(private route: ActivatedRoute, private postService: PostService) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.postService.getById(id).subscribe({
      next: post => this.post.set(post),
      error: () => this.notFound.set(true)
    });
  }
}
