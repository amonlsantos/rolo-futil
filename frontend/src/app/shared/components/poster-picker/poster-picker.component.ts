import { Component, EventEmitter, OnDestroy, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { TmdbService } from '../../../core/services/tmdb.service';
import { TmdbPosterRequest, TmdbSearchResult, TmdbShowSeasons } from '../../models/tmdb.model';

export const MAX_POSTER_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Pôster escolhido, ainda não enviado. Quem usa o componente aplica a escolha depois de salvar o post:
 * TMDB -> setTmdbPoster (o backend baixa e guarda o arquivo); arquivo -> uploadPoster.
 */
export type PosterChoice =
  | { kind: 'tmdb'; request: TmdbPosterRequest; previewUrl: string; label: string }
  | { kind: 'file'; file: File; previewUrl: string; label: string };

@Component({
  selector: 'app-poster-picker',
  standalone: true,
  imports: [FormsModule],
  template: `
    <fieldset class="poster-picker">
      <legend>Pôster <span class="muted">(opcional)</span></legend>

      @if (choice(); as c) {
        <div class="chosen">
          <img [src]="c.previewUrl" [alt]="'Pôster: ' + c.label" class="poster-img">
          <div class="chosen-info">
            <strong>{{ c.label }}</strong>
            <span class="muted">{{ c.kind === 'tmdb' ? 'Do TMDB: o arquivo é baixado e guardado pelo blog ao salvar.' : 'Arquivo enviado do seu computador.' }}</span>
            <div class="chosen-actions">
              <button type="button" class="button" (click)="clear()">Trocar pôster</button>
            </div>
          </div>
        </div>
      } @else {
        <div class="tabs" role="tablist">
          <button type="button" role="tab" [class.active]="tab() === 'tmdb'" [attr.aria-selected]="tab() === 'tmdb'" (click)="tab.set('tmdb')">Buscar no TMDB</button>
          <button type="button" role="tab" [class.active]="tab() === 'file'" [attr.aria-selected]="tab() === 'file'" (click)="tab.set('file')">Enviar arquivo</button>
        </div>

        @if (tab() === 'tmdb') {
          <div class="search-row">
            <input type="search" name="tmdbQuery" [(ngModel)]="query" placeholder="Nome do filme ou série"
                   aria-label="Buscar no TMDB" (keydown.enter)="$event.preventDefault(); search()">
            <select name="tmdbType" [(ngModel)]="type" aria-label="Tipo">
              <option value="movie">Filme</option>
              <option value="tv">Série</option>
            </select>
            <button type="button" class="button" (click)="search()" [disabled]="busy() || query.trim().length < 2">Buscar</button>
          </div>

          @if (error()) {
            <p class="picker-error">{{ error() }}</p>
          }

          @if (show(); as s) {
            <p class="results-head">
              <button type="button" class="link-button" (click)="show.set(null)">&larr; Resultados</button>
              <span>{{ s.name }}: escolha a temporada</span>
            </p>
            <div class="results">
              @if (s.posterPath) {
                <button type="button" class="result" (click)="pickShow(s)">
                  <img [src]="s.previewUrl" alt="" loading="lazy">
                  <span>Série inteira</span>
                </button>
              }
              @for (season of s.seasons; track season.seasonNumber) {
                @if (season.posterPath) {
                  <button type="button" class="result" (click)="pickSeason(s, season.seasonNumber, season.name, season.posterPath, season.previewUrl!)">
                    <img [src]="season.previewUrl" alt="" loading="lazy">
                    <span>{{ season.name }}@if (season.year) { ({{ season.year }}) }</span>
                  </button>
                }
              }
            </div>
          } @else if (results().length) {
            <div class="results">
              @for (r of results(); track r.tmdbId) {
                <button type="button" class="result" (click)="pickResult(r)" [disabled]="!r.posterPath || busy()">
                  @if (r.previewUrl) {
                    <img [src]="r.previewUrl" alt="" loading="lazy">
                  } @else {
                    <span class="no-poster">sem pôster</span>
                  }
                  <span>{{ r.title }}@if (r.year) { ({{ r.year }}) }</span>
                </button>
              }
            </div>
          } @else if (searched() && !busy() && !error()) {
            <p class="muted">Nada encontrado.</p>
          }
        } @else {
          <label class="file-drop">
            <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onFile($event)">
            <span>Escolher imagem</span>
            <span class="muted">JPEG, PNG ou WebP, até 5 MB. Ela é redimensionada no servidor.</span>
          </label>
          @if (error()) {
            <p class="picker-error">{{ error() }}</p>
          }
        }
      }
    </fieldset>
  `,
  styles: [`
    .poster-picker { border: 0; padding: 0; margin: 0 0 2.4rem; }
    .poster-picker legend { font-weight: 600; margin-bottom: 0.8rem; padding: 0; }
    .muted { color: var(--color-muted); font-weight: 400; font-size: 1.3rem; }

    .tabs { display: flex; gap: 0.4rem; margin-bottom: 1.6rem; border-bottom: 1px solid var(--bg-tertiary); }
    .tabs button {
      margin: 0 0 -1px; height: 3.6rem; line-height: 3.4rem; padding: 0 1.6rem; border: 1px solid transparent;
      border-radius: 4px 4px 0 0; background: none; text-transform: none; letter-spacing: 0; font-weight: 500; color: var(--color-muted);
    }
    .tabs button.active { border-color: var(--bg-tertiary); border-bottom-color: var(--bg-secondary); color: var(--color-heading); background: var(--bg-secondary); }

    .search-row { display: flex; gap: 0.8rem; margin-bottom: 1.6rem; flex-wrap: wrap; }
    .search-row input { flex: 1 1 22rem; margin: 0; }
    .search-row select { flex: 0 0 11rem; margin: 0; }
    .search-row button { margin: 0; }

    .results { display: grid; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: 1.2rem; }
    .result {
      display: flex; flex-direction: column; gap: 0.6rem; height: auto; padding: 0; margin: 0; border: 0; background: none;
      text-transform: none; letter-spacing: 0; font-weight: 400; line-height: 1.3; text-align: left; white-space: normal;
      font-size: 1.2rem; color: var(--color-display); cursor: pointer;
    }
    .result img, .result .no-poster {
      width: 100%; aspect-ratio: 2 / 3; object-fit: cover; border-radius: 4px; border: 2px solid transparent; background: var(--bg-tertiary);
    }
    .result .no-poster { display: flex; align-items: center; justify-content: center; color: var(--color-muted); }
    .result:hover:not(:disabled) img { border-color: var(--color); }
    .result:disabled { opacity: 0.45; cursor: not-allowed; }
    .results-head { display: flex; gap: 1.2rem; align-items: center; margin-bottom: 1.2rem; }
    .link-button { height: auto; padding: 0; margin: 0; border: 0; background: none; color: var(--color); text-transform: none; letter-spacing: 0; font-weight: 500; }

    .file-drop {
      display: flex; flex-direction: column; align-items: center; gap: 0.4rem; padding: 2.4rem; cursor: pointer;
      border: 1px dashed var(--color-muted); border-radius: 4px; text-align: center; font-weight: 500;
    }
    .file-drop:hover { border-color: var(--color); }
    .file-drop input { display: none; }

    .chosen { display: flex; gap: 2rem; align-items: flex-start; }
    .poster-img { width: 14rem; aspect-ratio: 2 / 3; object-fit: cover; border-radius: 4px; background: var(--bg-tertiary); }
    .chosen-info { display: flex; flex-direction: column; gap: 0.6rem; }
    .chosen-actions { display: flex; gap: 0.8rem; margin-top: 0.8rem; flex-wrap: wrap; }
    .chosen-actions .button { margin: 0; height: 3.4rem; line-height: 3.4rem; padding: 0 1.6rem; }

    .picker-error { color: var(--danger); margin: 0 0 1.2rem; }
  `]
})
export class PosterPickerComponent implements OnDestroy {
  /** Nova escolha (ou null ao limpar). */
  @Output() chosen = new EventEmitter<PosterChoice | null>();
  /** Sugestão de título a partir do TMDB: "Nome (ano)" ou "Série: Temporada N". */
  @Output() titleSuggestion = new EventEmitter<string>();

  protected readonly tab = signal<'tmdb' | 'file'>('tmdb');
  protected readonly choice = signal<PosterChoice | null>(null);
  protected readonly results = signal<TmdbSearchResult[]>([]);
  protected readonly show = signal<TmdbShowSeasons | null>(null);
  protected readonly busy = signal(false);
  protected readonly searched = signal(false);
  protected readonly error = signal('');
  protected query = '';
  protected type: 'movie' | 'tv' = 'movie';
  private objectUrl: string | null = null;

  constructor(private tmdb: TmdbService) {}

  ngOnDestroy(): void {
    this.revokeObjectUrl();
  }

  protected search(): void {
    const q = this.query.trim();
    if (q.length < 2) return;
    this.busy.set(true);
    this.error.set('');
    this.show.set(null);
    this.tmdb.search(q, this.type).subscribe({
      next: results => { this.results.set(results); this.searched.set(true); this.busy.set(false); },
      error: (err: HttpErrorResponse) => this.fail(err, 'Não foi possível buscar no TMDB.')
    });
  }

  protected pickResult(r: TmdbSearchResult): void {
    if (r.type === 'MOVIE') {
      const label = r.year ? `${r.title} (${r.year})` : r.title;
      this.select({ kind: 'tmdb', label, previewUrl: r.previewUrl!,
        request: { posterPath: r.posterPath!, tmdbType: 'MOVIE', tmdbId: r.tmdbId } });
      this.titleSuggestion.emit(label);
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.tmdb.seasons(r.tmdbId).subscribe({
      next: show => { this.show.set(show); this.busy.set(false); },
      error: (err: HttpErrorResponse) => this.fail(err, 'Não foi possível carregar as temporadas.')
    });
  }

  protected pickShow(s: TmdbShowSeasons): void {
    this.select({ kind: 'tmdb', label: s.name, previewUrl: s.previewUrl!,
      request: { posterPath: s.posterPath!, tmdbType: 'TV', tmdbId: s.tmdbId } });
    this.titleSuggestion.emit(s.name);
  }

  protected pickSeason(s: TmdbShowSeasons, seasonNumber: number, seasonName: string, posterPath: string, previewUrl: string): void {
    const label = `${s.name}: ${seasonName}`;
    this.select({ kind: 'tmdb', label, previewUrl,
      request: { posterPath, tmdbType: 'TV', tmdbId: s.tmdbId, seasonNumber } });
    this.titleSuggestion.emit(label);
  }

  protected onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      this.error.set('Use uma imagem JPEG, PNG ou WebP.');
      return;
    }
    if (file.size > MAX_POSTER_BYTES) {
      this.error.set('Arquivo grande demais (máximo 5 MB).');
      return;
    }
    this.error.set('');
    this.revokeObjectUrl();
    this.objectUrl = URL.createObjectURL(file);
    this.select({ kind: 'file', file, previewUrl: this.objectUrl, label: file.name });
  }

  protected clear(): void {
    this.choice.set(null);
    this.revokeObjectUrl();
    this.chosen.emit(null);
  }

  private select(choice: PosterChoice): void {
    if (choice.kind === 'tmdb') this.revokeObjectUrl();
    this.choice.set(choice);
    this.chosen.emit(choice);
  }

  private fail(err: HttpErrorResponse, fallback: string): void {
    const message = err.error?.message ?? fallback;
    this.error.set(message);
    this.busy.set(false);
    if (err.status === 503) this.results.set([]);
  }

  private revokeObjectUrl(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }
}
