import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Observable } from 'rxjs';
import { AdminService } from '../../../core/services/admin.service';
import { UserRole } from '../../../shared/models/user-role.enum';
import { AdminUser } from '../../../shared/models/user.model';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [FormsModule, DatePipe],
  template: `
    <h4>Usuários</h4>

    @if (message(); as m) {
      <p class="message" [class.error]="m.error">{{ m.text }}</p>
    }

    @if (loading()) {
      <p class="empty-text">Carregando…</p>
    } @else {
      <div class="table-wrap card">
        <table class="u-full-width">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Email</th>
              <th>Desde</th>
              <th>Roles</th>
              <th>Adicionar role</th>
            </tr>
          </thead>
          <tbody>
            @for (user of users(); track user.id) {
              <tr>
                <td>{{ user.name }}</td>
                <td class="email">{{ user.email }}</td>
                <td>{{ user.createdAt | date:'shortDate' }}</td>
                <td>
                  <div class="chips">
                    @for (role of user.roles; track role) {
                      <span class="chip">
                        {{ role }}
                        <button type="button" class="chip-remove" (click)="remove(user, role)"
                                [disabled]="busy()" [attr.aria-label]="'Remover ' + role + ' de ' + user.name">×</button>
                      </span>
                    } @empty {
                      <span class="no-roles">leitor</span>
                    }
                  </div>
                </td>
                <td>
                  @if (availableRoles(user).length) {
                    <div class="add-role">
                      <select [(ngModel)]="selected[user.id]" [attr.aria-label]="'Role para ' + user.name">
                        @for (role of availableRoles(user); track role) {
                          <option [value]="role">{{ role }}</option>
                        }
                      </select>
                      <button type="button" class="button-primary" (click)="assign(user)" [disabled]="busy()">Adicionar</button>
                    </div>
                  } @else {
                    <span class="no-roles">todas</span>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="5" class="empty-text">Nenhum usuário.</td></tr>
            }
          </tbody>
        </table>
      </div>
      <p class="hint">Mudanças nas roles valem no próximo login da pessoa.</p>
    }
  `,
  styles: [`
    .table-wrap { overflow-x: auto; padding: 1rem 2rem; }
    table { margin-bottom: 0; }
    th, td { border-bottom-color: var(--bg-tertiary); vertical-align: middle; }
    th { color: var(--color-heading); }
    .email { color: var(--color-muted); }
    .chips { display: flex; flex-wrap: wrap; gap: 0.6rem; }
    .chip {
      display: inline-flex; align-items: center; gap: 0.4rem;
      padding: 0.2rem 0.4rem 0.2rem 1rem; border-radius: 999px;
      background: var(--bg-tertiary); color: var(--color-display); font-size: 1.2rem; font-weight: 600;
    }
    .chip-remove {
      height: 2rem; width: 2rem; line-height: 1; padding: 0; margin: 0;
      border: none; border-radius: 50%; background: transparent; color: inherit; font-size: 1.6rem; cursor: pointer;
    }
    .chip-remove:hover:not(:disabled) { background: var(--danger-bg); color: #fff; }
    .no-roles { color: var(--color-muted); font-style: italic; }
    .add-role { display: flex; gap: 0.8rem; }
    .add-role select, .add-role button { margin: 0; }
    .add-role button { padding: 0 1.6rem; }
    .message { padding: 1rem 1.4rem; border-radius: 4px; border: 1px solid var(--color); color: var(--color-body); }
    .message.error { border-color: var(--danger); color: var(--danger); }
    .hint { color: var(--color-muted); font-size: 1.3rem; margin-top: 1rem; }
  `]
})
export class UserManagementComponent implements OnInit {
  protected readonly users = signal<AdminUser[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly message = signal<{ text: string; error: boolean } | null>(null);
  protected selected: Record<string, UserRole> = {};

  private readonly allRoles = Object.values(UserRole);

  constructor(private admin: AdminService) {}

  ngOnInit(): void {
    this.load();
  }

  protected availableRoles(user: AdminUser): UserRole[] {
    return this.allRoles.filter(r => !user.roles.includes(r));
  }

  protected assign(user: AdminUser): void {
    const role = this.selected[user.id] ?? this.availableRoles(user)[0];
    if (!role) return;
    this.run(this.admin.assignRole(user.id, role), `${role} adicionada para ${user.name}.`);
  }

  protected remove(user: AdminUser, role: UserRole): void {
    this.run(this.admin.removeRole(user.id, role), `${role} removida de ${user.name}.`);
  }

  private run(request: Observable<unknown>, success: string): void {
    this.busy.set(true);
    this.message.set(null);
    request.subscribe({
      next: () => {
        this.message.set({ text: success, error: false });
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.message.set({ text: err.error?.message ?? 'Erro ao atualizar roles.', error: true });
        this.busy.set(false);
      }
    });
  }

  private load(): void {
    this.admin.listUsers().subscribe({
      next: users => {
        this.users.set(users);
        this.selected = Object.fromEntries(users.map(u => [u.id, this.availableRoles(u)[0]]));
        this.loading.set(false);
        this.busy.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.message.set({ text: err.error?.message ?? 'Não foi possível carregar os usuários.', error: true });
        this.loading.set(false);
        this.busy.set(false);
      }
    });
  }
}
