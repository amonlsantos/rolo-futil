import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { LoginRequest } from '../../../shared/models/user.model';
import { NgIf } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, NgIf, RouterLink],
  template: `
    <div class="auth-page">
      <div class="card auth-card">
        <h4 class="auth-title">Login</h4>
        <form #loginForm="ngForm" (ngSubmit)="onSubmit()">
          <div class="form-field">
            <label for="email">Email</label>
            <input id="email" name="email" type="email" class="u-full-width" [(ngModel)]="request.email" required placeholder="your@email.com">
          </div>
          <div class="form-field">
            <label for="password">Password</label>
            <input id="password" name="password" type="password" class="u-full-width" [(ngModel)]="request.password" required placeholder="password">
          </div>
          <p *ngIf="error" class="error-text auth-error">{{ error }}</p>
          <div class="form-actions">
            <input type="submit" class="button-primary u-full-width" value="Login" [disabled]="loading">
          </div>
        </form>
        <p class="auth-footer">
          Não tem conta? <a routerLink="/register">Criar conta</a>
        </p>
      </div>
    </div>
  `,
})
export class LoginComponent {
  request: LoginRequest = { email: '', password: '' };
  loading = false;
  error = '';

  constructor(private auth: AuthService, private router: Router) {}

  onSubmit(): void {
    this.loading = true;
    this.error = '';
    this.auth.login(this.request).subscribe({
      next: () => this.router.navigate(['/']),
      error: () => { this.error = 'Invalid credentials'; this.loading = false; }
    });
  }
}
