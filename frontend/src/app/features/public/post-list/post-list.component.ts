import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { forkJoin, of, switchMap, tap, catchError, map } from 'rxjs';
import { PostSearch, PostService } from '../../../core/services/post.service';
import { CategoryService } from '../../../core/services/category.service';
import { TagService } from '../../../core/services/tag.service';
import { PostCardComponent } from '../../../shared/components/public/post-card/post-card.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { Category, Post, Tag } from '../../../shared/models/post.model';
import { Page } from '../../../shared/models/page.model';

const PAGE_SIZE = 12;

/** Estado dos filtros, espelhado na URL: ?categorias=a,b&tags=x&de=2026-01-01&ate=2026-06-30&ordem=antigos&pagina=2 */
interface Filters {
  categoryIds: string[];
  tagIds: string[];
  from: string | null;
  to: string | null;
  oldest: boolean;
  page: number; // 0-based (na URL é 1-based)
}

@Component({
  selector: 'app-post-list',
  standalone: true,
  imports: [PostCardComponent, PaginationComponent],
  template: `
    <header class="list-header">
      <div>
        <h3 class="list-title">Rolos</h3>
        <p class="list-count" aria-live="polite">
          @if (result(); as r) {
            {{ r.totalElements }} {{ r.totalElements === 1 ? 'rolo' : 'rolos' }}{{ activeCount() ? ' com esses filtros' : '' }}
          } @else {
            &nbsp;
          }
        </p>
      </div>
      <button type="button" class="button filters-toggle" (click)="filtersOpen.set(!filtersOpen())"
              [attr.aria-expanded]="filtersOpen()" aria-controls="post-filters">
        Filtros{{ activeCount() ? ' (' + activeCount() + ')' : '' }}
      </button>
    </header>

    <div class="list-layout">
      <aside id="post-filters" class="filters" [class.open]="filtersOpen()" aria-label="Filtros">
        <section class="filter-group">
          <h6>Ordem</h6>
          <div class="chips">
            <button type="button" class="chip" [class.on]="!filters().oldest" [attr.aria-pressed]="!filters().oldest" (click)="update({ oldest: false })">Mais recentes</button>
            <button type="button" class="chip" [class.on]="filters().oldest" [attr.aria-pressed]="filters().oldest" (click)="update({ oldest: true })">Mais antigos</button>
          </div>
        </section>

        <section class="filter-group">
          <h6>Publicado</h6>
          <div class="chips">
            <button type="button" class="chip" [class.on]="period() === 'month'" (click)="setPeriod('month')">Este mês</button>
            <button type="button" class="chip" [class.on]="period() === 'year'" (click)="setPeriod('year')">Este ano</button>
            <button type="button" class="chip" [class.on]="period() === 'all'" (click)="setPeriod('all')">Sempre</button>
          </div>
          <div class="dates">
            <label>De <input type="date" [value]="filters().from ?? ''" [max]="filters().to ?? ''" (change)="setDate('from', $event)"></label>
            <label>Até <input type="date" [value]="filters().to ?? ''" [min]="filters().from ?? ''" (change)="setDate('to', $event)"></label>
          </div>
        </section>

        @if (categories().length) {
          <section class="filter-group">
            <h6>Categorias <span class="muted">(qualquer uma)</span></h6>
            <div class="chips">
              @for (c of categories(); track c.id) {
                <button type="button" class="chip" [class.on]="filters().categoryIds.includes(c.id)"
                        [attr.aria-pressed]="filters().categoryIds.includes(c.id)"
                        (click)="toggle('categoryIds', c.id)">{{ c.name }} <span class="n">{{ c.postCount }}</span></button>
              }
            </div>
          </section>
        }

        @if (tags().length) {
          <section class="filter-group">
            <h6>Tags <span class="muted">(todas)</span></h6>
            <div class="chips">
              @for (t of tags(); track t.id) {
                <button type="button" class="chip" [class.on]="filters().tagIds.includes(t.id)"
                        [attr.aria-pressed]="filters().tagIds.includes(t.id)"
                        (click)="toggle('tagIds', t.id)">{{ t.name }} <span class="n">{{ t.postCount }}</span></button>
              }
            </div>
          </section>
        }

        @if (activeCount()) {
          <button type="button" class="button clear" (click)="clear()">Limpar filtros</button>
        }
      </aside>

      <section class="results" [class.loading]="loading()" [attr.aria-busy]="loading()">
        @if (error()) {
          <p class="error-text">{{ error() }}</p>
        } @else if (result(); as r) {
          @if (r.content.length) {
            <div class="posts-grid">
              @for (post of r.content; track post.id) {
                <app-post-card [post]="post" />
              }
            </div>
            <app-pagination [page]="r.page" [totalPages]="r.totalPages" (pageChange)="goToPage($event)" />
          } @else {
            <div class="empty">
              <p>{{ activeCount() ? 'Nenhum rolo com esses filtros.' : 'Nenhum rolo publicado ainda.' }}</p>
              @if (activeCount()) {
                <button type="button" class="button" (click)="clear()">Limpar filtros</button>
              }
            </div>
          }
        }
      </section>
    </div>
  `,
  styles: [`
    .list-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 2rem; margin-bottom: 2.4rem; }
    .list-title { margin-bottom: 0.2rem; }
    .list-count { color: var(--color-muted); margin: 0; }
    .filters-toggle { display: none; margin: 0; }

    .list-layout { display: grid; grid-template-columns: 26rem 1fr; gap: 3.2rem; align-items: start; }
    .filters { position: sticky; top: 2rem; display: flex; flex-direction: column; gap: 2.4rem; }
    .filter-group h6 { font-size: 1.3rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 1rem; color: var(--color-display); }
    .muted { color: var(--color-muted); font-weight: 400; text-transform: none; letter-spacing: 0; }
    .chips { display: flex; flex-wrap: wrap; gap: 0.6rem; }
    .chip {
      height: 3rem; line-height: 2.8rem; padding: 0 1.2rem; margin: 0; border-radius: 999px;
      text-transform: none; letter-spacing: 0; font-weight: 500; font-size: 1.3rem;
    }
    .chip.on { background: var(--accent-bg); border-color: var(--accent-bg); color: var(--on-accent); }
    .chip .n { opacity: 0.6; font-size: 1.1rem; margin-left: 0.3rem; }
    .dates { display: flex; gap: 0.8rem; margin-top: 1rem; }
    .dates label { flex: 1; display: flex; flex-direction: column; gap: 0.3rem; font-size: 1.2rem; font-weight: 500; color: var(--color-muted); margin: 0; }
    .dates input {
      margin: 0; width: 100%; height: 3.8rem; padding: 0 0.6rem; border-radius: 4px;
      background-color: var(--bg-primary); border: 1px solid var(--bg-tertiary); color: var(--color-body);
    }
    .dates input:focus { border-color: var(--color); outline: none; }
    .dates input::-webkit-calendar-picker-indicator { cursor: pointer; opacity: 0.7; }
    .dates input::-webkit-calendar-picker-indicator:hover { opacity: 1; }
    .clear { margin: 0; align-self: flex-start; }

    .results { min-height: 40vh; transition: opacity 0.15s; }
    .results.loading { opacity: 0.5; pointer-events: none; }
    .posts-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 2rem; }
    .empty { text-align: center; padding: 6rem 0; color: var(--color-muted); }
    .empty .button { margin-top: 1rem; }

    @media (max-width: 800px) {
      .filters-toggle { display: inline-block; }
      .list-layout { grid-template-columns: 1fr; gap: 2rem; }
      .filters { display: none; position: static; padding: 2rem; border: 1px solid var(--bg-tertiary); border-radius: 4px; background: var(--bg-secondary); }
      .filters.open { display: flex; }
    }
  `]
})
export class PostListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly postService = inject(PostService);
  private readonly categoryService = inject(CategoryService);
  private readonly tagService = inject(TagService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly filters = signal<Filters>({ categoryIds: [], tagIds: [], from: null, to: null, oldest: false, page: 0 });
  protected readonly result = signal<Page<Post> | null>(null);
  protected readonly categories = signal<Category[]>([]);
  protected readonly tags = signal<Tag[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly filtersOpen = signal(false);

  /** Quantos filtros estão ativos (a ordem não conta). */
  protected readonly activeCount = computed(() => {
    const f = this.filters();
    return f.categoryIds.length + f.tagIds.length + (f.from || f.to ? 1 : 0);
  });

  protected readonly period = computed<'month' | 'year' | 'all' | null>(() => {
    const { from, to } = this.filters();
    if (!from && !to) return 'all';
    const today = isoDate(new Date());
    if (to === today && from === isoDate(startOfMonth())) return 'month';
    if (to === today && from === isoDate(startOfYear())) return 'year';
    return null;
  });

  ngOnInit(): void {
    // Só categorias e tags com posts publicados entram nos filtros
    forkJoin({ categories: this.categoryService.getAll(), tags: this.tagService.getAll() }).subscribe({
      next: ({ categories, tags }) => {
        const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'pt-BR');
        this.categories.set(categories.filter(c => c.postCount > 0).sort(byName));
        this.tags.set(tags.filter(t => t.postCount > 0).sort(byName));
      }
    });

    // A URL é a fonte da verdade: mudou a URL (filtro, página, voltar do navegador) -> busca de novo
    this.route.queryParamMap.pipe(
      map(params => fromParams(params)),
      tap(filters => { this.filters.set(filters); this.loading.set(true); this.error.set(''); }),
      switchMap(filters => this.postService.search(toSearch(filters)).pipe(
        catchError(() => {
          this.error.set('Não foi possível carregar os rolos.');
          return of(null);
        })
      )),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(page => {
      if (page) {
        // Página além do fim (ex.: link antigo): vai para a última existente
        if (page.content.length === 0 && page.totalPages > 0 && page.page >= page.totalPages) {
          this.goToPage(page.totalPages - 1);
          return;
        }
        this.result.set(page);
      }
      this.loading.set(false);
    });
  }

  protected update(change: Partial<Filters>): void {
    // Qualquer mudança de filtro volta para a primeira página
    this.navigate({ ...this.filters(), page: 0, ...change });
  }

  protected toggle(key: 'categoryIds' | 'tagIds', id: string): void {
    const current = this.filters()[key];
    this.update({ [key]: current.includes(id) ? current.filter(x => x !== id) : [...current, id] });
  }

  protected setDate(key: 'from' | 'to', event: Event): void {
    const value = (event.target as HTMLInputElement).value || null;
    const change: Partial<Filters> = { [key]: value };
    const { from, to } = { ...this.filters(), ...change };
    // Datas invertidas: ajusta a outra ponta em vez de devolver erro
    if (from && to && from > to) {
      if (key === 'from') change.to = from; else change.from = to;
    }
    this.update(change);
  }

  protected setPeriod(period: 'month' | 'year' | 'all'): void {
    if (period === 'all') {
      this.update({ from: null, to: null });
      return;
    }
    const start = period === 'month' ? startOfMonth() : startOfYear();
    this.update({ from: isoDate(start), to: isoDate(new Date()) });
  }

  protected clear(): void {
    this.navigate({ ...this.filters(), categoryIds: [], tagIds: [], from: null, to: null, page: 0 });
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.filters(), page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private navigate(filters: Filters): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: toParams(filters) });
  }
}

function fromParams(params: ParamMap): Filters {
  const list = (key: string) => (params.get(key) ?? '').split(',').filter(Boolean);
  const date = (key: string) => {
    const value = params.get(key);
    return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
  };
  const page = Number.parseInt(params.get('pagina') ?? '1', 10);
  return {
    categoryIds: list('categorias'),
    tagIds: list('tags'),
    from: date('de'),
    to: date('ate'),
    oldest: params.get('ordem') === 'antigos',
    page: Number.isFinite(page) && page > 1 ? page - 1 : 0,
  };
}

/** Parâmetros vazios viram null, e o Router os remove da URL. */
function toParams(f: Filters): Record<string, string | null> {
  return {
    categorias: f.categoryIds.length ? f.categoryIds.join(',') : null,
    tags: f.tagIds.length ? f.tagIds.join(',') : null,
    de: f.from,
    ate: f.to,
    ordem: f.oldest ? 'antigos' : null,
    pagina: f.page > 0 ? String(f.page + 1) : null,
  };
}

function toSearch(f: Filters): PostSearch {
  return { page: f.page, size: PAGE_SIZE, categoryIds: f.categoryIds, tagIds: f.tagIds, from: f.from, to: f.to,
    sort: f.oldest ? 'oldest' : 'newest' };
}

/** yyyy-MM-dd no fuso local (toISOString usaria UTC e poderia virar o dia). */
function isoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function startOfMonth(): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function startOfYear(): Date {
  return new Date(new Date().getFullYear(), 0, 1);
}
