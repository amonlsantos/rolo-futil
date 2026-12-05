import { Component } from '@angular/core';
import { IsActiveMatchOptions, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIf } from '@angular/common';
import { AuthService } from './core/auth/auth.service';
import { Permission } from './shared/models/permission.enum';
import { ThemeService } from './core/services/theme.service';
import { LogoComponent } from './shared/components/logo/logo.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgIf, LogoComponent],
  template: `
    <div class="navbar">
      <div class="container">
        <a class="brand" routerLink="/" aria-label="rolo futil - início"><app-logo /></a>
        <div class="nav-links">
          <ng-container *ngIf="auth.isAuthenticated(); else guest">
            <a routerLink="/posts" routerLinkActive="active" [routerLinkActiveOptions]="rolosActive">Rolos</a>
            <a *ngIf="auth.hasPermission(Permission.POST_CREATE)" routerLink="/writer/drafts" routerLinkActive="active">Drafts</a>
            <a *ngIf="auth.hasPermission(Permission.POST_PUBLISH)" routerLink="/editor/posts" routerLinkActive="active">Publicação</a>
            <a *ngIf="auth.hasPermission(Permission.TAXONOMY_MANAGE)" routerLink="/editor/tags" routerLinkActive="active">Tags</a>
            <a *ngIf="auth.hasPermission(Permission.USER_ROLE_MANAGE)" routerLink="/admin/users" routerLinkActive="active">Users</a>
            <a routerLink="/sobre" routerLinkActive="active">Sobre mim</a>
            <a href="#" (click)="logout(); $event.preventDefault()">Logout</a>
          </ng-container>
          <ng-template #guest>
            <a routerLink="/posts" routerLinkActive="active" [routerLinkActiveOptions]="rolosActive">Rolos</a>
            <a routerLink="/login" routerLinkActive="active">Login</a>
            <a routerLink="/register" routerLinkActive="active">Criar conta</a>
            <a routerLink="/sobre" routerLinkActive="active">Sobre mim</a>
          </ng-template>
        </div>
      </div>
      <button type="button" class="theme-toggle" (click)="theme.toggle()"
              [attr.aria-label]="theme.theme() === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'"
              [title]="theme.theme() === 'dark' ? 'Modo claro' : 'Modo escuro'">
        @if (theme.theme() === 'dark') {
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" /></svg>
        } @else {
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z" /></svg>
        }
      </button>
    </div>

    <main class="container section app-main">
      <router-outlet />
    </main>

    <footer class="container app-footer">
      <p>Pôsteres e dados de filmes: <a href="https://www.themoviedb.org" target="_blank" rel="noopener">TMDB</a>. Este site usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</p>
    </footer>
  `,
})
export class App {
  protected readonly Permission = Permission;
  /** "Rolos" fica ativo em /posts com qualquer filtro, mas não em /posts/:id. */
  protected readonly rolosActive: IsActiveMatchOptions = { paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' };

  constructor(protected auth: AuthService, protected theme: ThemeService, private router: Router) {}

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
