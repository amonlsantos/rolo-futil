import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, Observable, of, switchMap, tap } from 'rxjs';
import { PostEditorService } from '../../../core/services/post-editor.service';
import { CategoryService } from '../../../core/services/category.service';
import { TagService } from '../../../core/services/tag.service';
import { AuthService } from '../../../core/auth/auth.service';
import { Category, CreatePostRequest, Post, Tag } from '../../../shared/models/post.model';
import { Permission } from '../../../shared/models/permission.enum';
import { PosterChoice, PosterPickerComponent } from '../../../shared/components/poster-picker/poster-picker.component';

const MAX_TAGS = 10;

@Component({
  selector: 'app-create-post',
  standalone: true,
  imports: [FormsModule, RouterLink, PosterPickerComponent],
  template: `
    <div class="post-form-page">
      <h4 class="post-form-title">Novo post</h4>
      <p class="post-form-hint">Salve como rascunho para continuar depois, ou publique direto: o post ganha o próximo número de rolo. Buscar o pôster no TMDB preenche o título se ele estiver vazio.</p>

      @if (!loading() && !categories().length) {
        <p class="message error">
          Ainda não existe nenhuma categoria.
          @if (canManageTaxonomy) {
            <a routerLink="/editor/tags">Crie uma em Tags</a> antes de escrever.
          } @else {
            Peça a um editor para criar uma antes de escrever.
          }
        </p>
      }

      <form #form="ngForm" (ngSubmit)="save(false)" class="card post-form">
        <div class="post-form-row">
          <div class="form-field post-form-grow">
            <label for="title">Título</label>
            <input id="title" name="title" class="u-full-width" type="text" [(ngModel)]="request.title"
                   required minlength="3" maxlength="200">
          </div>

          <div class="form-field post-form-category">
            <label for="category">Categoria</label>
            <select id="category" name="category" class="u-full-width" [(ngModel)]="request.categoryId" required>
              <option value="" disabled>Escolha…</option>
              @for (category of categories(); track category.id) {
                <option [value]="category.id">{{ category.name }}</option>
              }
            </select>
          </div>
        </div>

        <div class="form-field">
          <label for="content">Conteúdo</label>
          <textarea id="content" name="content" class="u-full-width" [(ngModel)]="request.content" rows="14"
                    required minlength="10"></textarea>
        </div>

        <app-poster-picker (chosen)="onPoster($event)" (titleSuggestion)="onTitleSuggestion($event)" />

        <fieldset class="form-field tags-field">
          <legend>Tags <span class="muted">({{ request.tagIds.length }}/{{ maxTags }})</span></legend>
          @if (tags().length) {
            <div class="tag-options">
              @for (tag of tags(); track tag.id) {
                <button type="button" class="tag-option" [class.selected]="isSelected(tag)"
                        [attr.aria-pressed]="isSelected(tag)"
                        [disabled]="!isSelected(tag) && request.tagIds.length >= maxTags"
                        (click)="toggleTag(tag)">{{ tag.name }}</button>
              }
            </div>
          } @else {
            <p class="muted">Nenhuma tag cadastrada.</p>
          }
        </fieldset>

        @if (error()) {
          <p class="message error">{{ error() }}</p>
        }

        <div class="form-actions post-form-actions">
          <button type="button" class="button" (click)="cancel()">Cancelar</button>
          @if (canPublish) {
            <input type="submit" class="button" value="Salvar rascunho" [disabled]="form.invalid || saving()">
            <button type="button" class="button-primary" (click)="save(true)" [disabled]="form.invalid || saving()">Publicar</button>
          } @else {
            <input type="submit" class="button-primary" value="Salvar rascunho" [disabled]="form.invalid || saving()">
          }
        </div>
      </form>
    </div>
  `,
  styles: [`
    .post-form-page { max-width: 80rem; margin: 0 auto; padding: 2rem 0 4rem; }
    .post-form-title { margin-bottom: 0.8rem; }
    .post-form-hint { color: var(--color-muted); margin-bottom: 2.4rem; }
    .post-form { padding: 3.2rem 3.2rem 2.8rem; margin-bottom: 0; }
    .post-form-row { display: flex; gap: 2rem; flex-wrap: wrap; }
    .post-form-grow { flex: 1 1 32rem; }
    .post-form-category { flex: 0 1 24rem; }
    .post-form-actions { display: flex; justify-content: flex-end; gap: 1.2rem; margin-top: 2.8rem; }
    .post-form-actions .button, .post-form-actions input { padding: 0 3rem; }

    .tags-field { border: 0; padding: 0; margin: 0 0 2rem; }
    .tags-field legend { font-weight: 600; margin-bottom: 0.8rem; padding: 0; }
    .tag-options { display: flex; flex-wrap: wrap; gap: 0.8rem; }
    .tag-option {
      height: 3.2rem; line-height: 3rem; padding: 0 1.4rem; margin: 0;
      border-radius: 999px; text-transform: none; letter-spacing: 0; font-weight: 500; font-size: 1.3rem;
    }
    .tag-option.selected { background: var(--accent-bg); border-color: var(--accent-bg); color: var(--on-accent); }
    .tag-option:disabled { opacity: 0.4; cursor: not-allowed; }
    .muted { color: var(--color-muted); font-weight: 400; }

    .message { padding: 1rem 1.4rem; border-radius: 4px; border: 1px solid var(--danger); color: var(--danger); margin-bottom: 2rem; }

    @media (max-width: 550px) {
      .post-form { padding: 2.4rem 2rem 2rem; }
      .post-form-category { flex-basis: 100%; }
      .post-form-actions > * { flex: 1; }
    }
  `]
})
export class CreatePostComponent implements OnInit {
  request: CreatePostRequest = { title: '', content: '', categoryId: '', tagIds: [] };
  protected readonly categories = signal<Category[]>([]);
  protected readonly tags = signal<Tag[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly maxTags = MAX_TAGS;
  protected readonly canManageTaxonomy: boolean;
  protected readonly canPublish: boolean;
  /** Rascunho já criado nesta tela (evita duplicar ao tentar publicar de novo). */
  private savedDraft: Post | null = null;
  private poster: PosterChoice | null = null;
  private posterApplied = false;

  constructor(
    private postEditor: PostEditorService,
    private categoryService: CategoryService,
    private tagService: TagService,
    auth: AuthService,
    private router: Router,
  ) {
    this.canManageTaxonomy = auth.hasPermission(Permission.TAXONOMY_MANAGE);
    this.canPublish = auth.hasPermission(Permission.POST_PUBLISH);
  }

  ngOnInit(): void {
    forkJoin({ categories: this.categoryService.getAll(), tags: this.tagService.getAll() }).subscribe({
      next: ({ categories, tags }) => {
        this.categories.set(categories);
        this.tags.set(tags);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Não foi possível carregar categorias e tags.');
        this.loading.set(false);
      }
    });
  }

  protected isSelected(tag: Tag): boolean {
    return this.request.tagIds.includes(tag.id);
  }

  protected toggleTag(tag: Tag): void {
    this.request.tagIds = this.isSelected(tag)
      ? this.request.tagIds.filter(id => id !== tag.id)
      : [...this.request.tagIds, tag.id];
  }

  cancel(): void {
    this.router.navigate(['/writer/drafts']);
  }

  protected onPoster(choice: PosterChoice | null): void {
    this.poster = choice;
    this.posterApplied = false;
  }

  /** Preenche o título com o nome do TMDB só se ainda estiver vazio. */
  protected onTitleSuggestion(title: string): void {
    if (!this.request.title.trim()) this.request.title = title;
  }

  /**
   * Etapas: salvar (criar ou, se já criado nesta tela, atualizar) -> pôster -> publicar.
   * Se uma etapa falha, o que já deu certo não é refeito na nova tentativa (sem rascunho duplicado).
   */
  save(publish: boolean): void {
    if (publish && !this.canPublish) return;
    this.saving.set(true);
    this.error.set('');
    let stage: 'save' | 'poster' | 'publish' = 'save';

    const saved = this.savedDraft;
    const draft$: Observable<Post> = (saved
      ? this.postEditor.edit(saved.id, { ...this.request, id: saved.id })
      : this.postEditor.write(this.request)
    ).pipe(tap(post => this.savedDraft = post));

    const withPoster$ = draft$.pipe(
      tap(() => stage = 'poster'),
      switchMap(post => this.applyPoster(post))
    );
    const result$ = publish
      ? withPoster$.pipe(tap(() => stage = 'publish'), switchMap(post => this.postEditor.publish(post.id)))
      : withPoster$;

    result$.subscribe({
      next: post => publish
        ? this.router.navigate(['/posts', post.id])
        : this.router.navigate(['/writer/drafts']),
      error: (err: HttpErrorResponse) => {
        const detail = err.error?.message ?? '';
        const prefix = stage === 'poster' ? 'O rascunho foi salvo, mas o pôster não.'
          : stage === 'publish' ? 'O rascunho foi salvo, mas não deu para publicar.'
          : 'Erro ao salvar o post.';
        this.error.set(`${prefix} ${detail}`.trim());
        this.saving.set(false);
      }
    });
  }

  /** Envia o pôster escolhido (uma vez só por escolha). */
  private applyPoster(post: Post): Observable<Post> {
    const choice = this.poster;
    if (!choice || this.posterApplied) return of(post);
    const request$ = choice.kind === 'tmdb'
      ? this.postEditor.setTmdbPoster(post.id, choice.request)
      : this.postEditor.uploadPoster(post.id, choice.file);
    return request$.pipe(tap(() => this.posterApplied = true));
  }
}
