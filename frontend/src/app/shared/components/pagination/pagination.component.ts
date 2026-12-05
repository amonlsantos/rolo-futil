import { Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';

/** ‹ 1 … 4 5 6 … 20 › — páginas começam em 0 internamente e aparecem a partir de 1. Some com 1 página só. */
@Component({
  selector: 'app-pagination',
  standalone: true,
  template: `
    @if (total() > 1) {
      <nav class="pagination" aria-label="Paginação">
        <button type="button" class="page-btn" (click)="go(current() - 1)" [disabled]="current() === 0" aria-label="Página anterior">‹</button>
        @for (item of items(); track $index) {
          @if (item === null) {
            <span class="gap" aria-hidden="true">…</span>
          } @else {
            <button type="button" class="page-btn" [class.active]="item === current()"
                    [attr.aria-current]="item === current() ? 'page' : null"
                    [attr.aria-label]="'Página ' + (item + 1)"
                    (click)="go(item)">{{ item + 1 }}</button>
          }
        }
        <button type="button" class="page-btn" (click)="go(current() + 1)" [disabled]="current() >= total() - 1" aria-label="Próxima página">›</button>
      </nav>
    }
  `,
  styles: [`
    .pagination { display: flex; justify-content: center; align-items: center; gap: 0.6rem; flex-wrap: wrap; margin: 3.2rem 0 1rem; }
    .page-btn {
      min-width: 3.8rem; height: 3.8rem; line-height: 3.6rem; padding: 0 1rem; margin: 0;
      text-transform: none; letter-spacing: 0; font-weight: 500; font-size: 1.4rem;
    }
    .page-btn.active { background: var(--accent-bg); border-color: var(--accent-bg); color: var(--on-accent); }
    .page-btn:disabled { opacity: 0.35; cursor: default; }
    .gap { color: var(--color-muted); padding: 0 0.2rem; }
  `]
})
export class PaginationComponent {
  @Input({ required: true }) set page(value: number) { this.current.set(value); }
  @Input({ required: true }) set totalPages(value: number) { this.total.set(value); }
  @Output() pageChange = new EventEmitter<number>();

  protected readonly current = signal(0);
  protected readonly total = signal(0);

  /** Primeira, última, a atual e 1 vizinha de cada lado; null = reticências. */
  protected readonly items = computed<(number | null)[]>(() => {
    const total = this.total();
    const current = this.current();
    const pages = new Set([0, total - 1, current - 1, current, current + 1]);
    const sorted = [...pages].filter(p => p >= 0 && p < total).sort((a, b) => a - b);
    const result: (number | null)[] = [];
    sorted.forEach((p, i) => {
      if (i > 0 && p - sorted[i - 1] === 2) result.push(p - 1);   // buraco de 1: mostra o número
      else if (i > 0 && p - sorted[i - 1] > 2) result.push(null); // buraco maior: reticências
      result.push(p);
    });
    return result;
  });

  protected go(page: number): void {
    if (page < 0 || page >= this.total() || page === this.current()) return;
    this.pageChange.emit(page);
  }
}
