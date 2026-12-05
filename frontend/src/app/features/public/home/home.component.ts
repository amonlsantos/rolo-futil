import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PostService } from '../../../core/services/post.service';
import { PostCardComponent } from '../../../shared/components/public/post-card/post-card.component';
import { LogoComponent } from '../../../shared/components/logo/logo.component';
import { Post } from '../../../shared/models/post.model';

const LATEST = 6;

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, PostCardComponent, LogoComponent],
  template: `
    <div class="row text-center hero-section">
      <div class="twelve columns">
        <app-logo class="hero-logo" />
        <p class="hero-subtitle">Nada mais fútil que um rolo de filme.</p>
      </div>
    </div>

    @if (posts().length) {
      <section class="latest">
        <div class="latest-head">
          <h5>Últimos rolos</h5>
          @if (total() > posts().length) {
            <a routerLink="/posts">Ver todos os {{ total() }} rolos &rarr;</a>
          }
        </div>
        <div class="posts-grid">
          @for (post of posts(); track post.id) {
            <app-post-card [post]="post" />
          }
        </div>
      </section>
    } @else if (loaded()) {
      <p class="empty-text text-center">Nenhum rolo publicado ainda.</p>
    }
  `,
  styles: [`
    /* Preenche o <main> (tudo entre o navbar e o fim da tela) e centraliza o
       conteúdo verticalmente; com muitos posts, simplesmente cresce. */
    :host {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      /* Puxa o centro um pouco para cima (centro óptico): cada 2vh aqui sobe ~1vh */
      padding-bottom: 10vh;
    }
    :host > :last-child { margin-bottom: 0; }
    .latest-head { display: flex; justify-content: space-between; align-items: baseline; gap: 2rem; margin-bottom: 1.6rem; flex-wrap: wrap; }
    .latest-head h5 { margin: 0; }
    .posts-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 2rem; }
    .hero-section { margin-bottom: 3rem; }
    .hero-subtitle { color: var(--color-muted); margin-bottom: 0; }
    .empty-text { padding: 0; }
    .hero-logo { height: 180px; margin-bottom: 1rem; color: var(--color-display); }
  `]
})
export class HomeComponent implements OnInit {
  protected readonly posts = signal<Post[]>([]);
  protected readonly total = signal(0);
  protected readonly loaded = signal(false);

  constructor(private postService: PostService) {}

  ngOnInit(): void {
    this.postService.search({ size: LATEST }).subscribe({
      next: page => { this.posts.set(page.content); this.total.set(page.totalElements); this.loaded.set(true); },
      error: () => this.loaded.set(true)
    });
  }
}
