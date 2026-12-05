import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, Observable } from 'rxjs';
import { CategoryService } from '../../../core/services/category.service';
import { TagService } from '../../../core/services/tag.service';
import { Category, Tag } from '../../../shared/models/post.model';

/** Gestão de categorias e tags (permissão TAXONOMY_MANAGE: editor e admin). */
@Component({
  selector: 'app-taxonomy',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h4>Tags e categorias</h4>

    @if (message(); as m) {
      <p class="message" [class.error]="m.error">{{ m.text }}</p>
    }

    <div class="taxonomy-grid">
      <section class="card taxonomy-card">
        <h5>Categorias</h5>
        <p class="hint">Todo post tem exatamente uma categoria.</p>

        <form class="add-row" (ngSubmit)="addCategory()">
          <input name="category" type="text" [(ngModel)]="newCategory" placeholder="Ex.: Resenha"
                 maxlength="50" aria-label="Nova categoria" required>
          <button type="submit" class="button-primary" [disabled]="busy() || newCategory.trim().length < 2">Adicionar</button>
        </form>

        <ul class="item-list">
          @for (category of categories(); track category.id) {
            <li>
              <span class="item-name">{{ category.name }}</span>
              <span class="item-count">{{ category.postCount }} {{ category.postCount === 1 ? 'publicado' : 'publicados' }}</span>
              <button type="button" class="item-remove" (click)="removeCategory(category)" [disabled]="busy()"
                      [attr.aria-label]="'Excluir categoria ' + category.name">×</button>
            </li>
          } @empty {
            <li class="empty">Nenhuma categoria ainda.</li>
          }
        </ul>
      </section>

      <section class="card taxonomy-card">
        <h5>Tags</h5>
        <p class="hint">Até 10 por post. Separe várias por vírgula para criar de uma vez.</p>

        <form class="add-row" (ngSubmit)="addTags()">
          <input name="tags" type="text" [(ngModel)]="newTags" placeholder="Ex.: Ficção científica, Anos 80"
                 aria-label="Novas tags" required>
          <button type="submit" class="button-primary" [disabled]="busy() || !parseTags().length">Adicionar</button>
        </form>

        <ul class="item-list">
          @for (tag of tags(); track tag.id) {
            <li>
              <span class="item-name">{{ tag.name }}</span>
              <span class="item-count">{{ tag.postCount }} {{ tag.postCount === 1 ? 'publicado' : 'publicados' }}</span>
              <button type="button" class="item-remove" (click)="removeTag(tag)" [disabled]="busy()"
                      [attr.aria-label]="'Excluir tag ' + tag.name">×</button>
            </li>
          } @empty {
            <li class="empty">Nenhuma tag ainda.</li>
          }
        </ul>
      </section>
    </div>
    <p class="hint">Só dá para excluir categorias e tags que não estão em nenhum post (nem em rascunhos).</p>
  `,
  styles: [`
    .taxonomy-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(32rem, 1fr)); gap: 2.4rem; margin-bottom: 1.6rem; }
    .taxonomy-card { padding: 2.8rem; margin: 0; }
    .taxonomy-card h5 { margin-bottom: 0.4rem; }
    .hint { color: var(--color-muted); font-size: 1.3rem; margin-bottom: 2rem; }
    .add-row { display: flex; gap: 0.8rem; margin-bottom: 2rem; }
    .add-row input { flex: 1; margin: 0; height: 4.2rem; }
    .add-row button { margin: 0; height: 4.2rem; padding: 0 1.8rem; }
    .item-list { list-style: none; margin: 0; padding: 0; }
    .item-list li {
      display: flex; align-items: center; gap: 1.2rem; margin: 0;
      padding: 1rem 0; border-top: 1px solid var(--bg-tertiary);
    }
    .item-name { flex: 1; color: var(--color-heading); font-weight: 500; }
    .item-count { color: var(--color-muted); font-size: 1.2rem; }
    .item-remove {
      height: 2.8rem; width: 2.8rem; line-height: 1; padding: 0; margin: 0;
      border: 1px solid var(--bg-tertiary); border-radius: 50%; font-size: 1.6rem; text-transform: none;
    }
    .item-remove:hover:not(:disabled) { background: var(--danger-bg); border-color: var(--danger-bg); color: #fff; }
    .empty { color: var(--color-muted); font-style: italic; }
    .message { padding: 1rem 1.4rem; border-radius: 4px; border: 1px solid var(--color); }
    .message.error { border-color: var(--danger); color: var(--danger); }
  `]
})
export class TaxonomyComponent implements OnInit {
  protected readonly categories = signal<Category[]>([]);
  protected readonly tags = signal<Tag[]>([]);
  protected readonly busy = signal(false);
  protected readonly message = signal<{ text: string; error: boolean } | null>(null);
  protected newCategory = '';
  protected newTags = '';

  constructor(private categoryService: CategoryService, private tagService: TagService) {}

  ngOnInit(): void {
    this.load();
  }

  /** "a, b ,  c" -> ["a", "b", "c"], sem vazios nem repetidos */
  protected parseTags(): string[] {
    return [...new Set(this.newTags.split(',').map(t => t.trim()).filter(t => t.length > 0))];
  }

  protected addCategory(): void {
    const name = this.newCategory.trim();
    this.run(this.categoryService.create(name), `Categoria "${name}" criada.`, () => this.newCategory = '');
  }

  protected addTags(): void {
    const names = this.parseTags();
    const label = names.length === 1 ? `Tag "${names[0]}" criada.` : `${names.length} tags criadas.`;
    this.run(this.tagService.create(names), label, () => this.newTags = '');
  }

  protected removeCategory(category: Category): void {
    if (!confirm(`Excluir a categoria "${category.name}"?`)) return;
    this.run(this.categoryService.delete(category.id), `Categoria "${category.name}" excluída.`);
  }

  protected removeTag(tag: Tag): void {
    if (!confirm(`Excluir a tag "${tag.name}"?`)) return;
    this.run(this.tagService.delete(tag.id), `Tag "${tag.name}" excluída.`);
  }

  private run(request: Observable<unknown>, success: string, onSuccess?: () => void): void {
    this.busy.set(true);
    this.message.set(null);
    request.subscribe({
      next: () => {
        onSuccess?.();
        this.message.set({ text: success, error: false });
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        const text = err.status === 409
          ? 'Não dá para excluir: ainda existem posts usando este item.'
          : err.error?.message ?? 'Erro ao salvar.';
        this.message.set({ text, error: true });
        this.busy.set(false);
      }
    });
  }

  private load(): void {
    forkJoin({ categories: this.categoryService.getAll(), tags: this.tagService.getAll() }).subscribe({
      next: ({ categories, tags }) => {
        const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'pt-BR');
        this.categories.set([...categories].sort(byName));
        this.tags.set([...tags].sort(byName));
        this.busy.set(false);
      },
      error: () => {
        this.message.set({ text: 'Não foi possível carregar tags e categorias.', error: true });
        this.busy.set(false);
      }
    });
  }
}
