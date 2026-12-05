import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, RegisterRequest } from '../../shared/models/user.model';
import { Permission } from '../../shared/models/permission.enum';

const TOKEN_KEY = 'token';
const PERMISSIONS_KEY = 'permissions';

/**
 * Sessão do usuário. O front só conhece PERMISSÕES (o que pode fazer), nunca os nomes das roles.
 * Elas servem apenas para mostrar/esconder telas: quem autoriza de verdade é o backend.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  private tokenSubject = new BehaviorSubject<string | null>(null);
  private permissionsSubject = new BehaviorSubject<Permission[]>([]);

  token$ = this.tokenSubject.asObservable();
  permissions$ = this.permissionsSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadFromStorage();
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, request).pipe(
      tap(res => this.saveSession(res))
    );
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, request).pipe(
      tap(res => this.saveSession(res))
    );
  }

  logout(): void {
    // Remove só a sessão (não usar localStorage.clear(): apagaria a preferência de tema)
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(PERMISSIONS_KEY);
    localStorage.removeItem('roles'); // chave antiga, de versões anteriores
    this.tokenSubject.next(null);
    this.permissionsSubject.next([]);
  }

  getToken(): string | null {
    return this.tokenSubject.value;
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;
    try {
      const decoded: any = jwtDecode(token);
      return decoded.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  hasPermission(permission: Permission): boolean {
    return this.permissionsSubject.value.includes(permission);
  }

  hasAnyPermission(permissions: Permission[]): boolean {
    return permissions.some(p => this.hasPermission(p));
  }

  private saveSession(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(PERMISSIONS_KEY, JSON.stringify(res.permissions ?? []));
    localStorage.removeItem('roles');
    this.tokenSubject.next(res.token);
    this.permissionsSubject.next(res.permissions ?? []);
  }

  private loadFromStorage(): void {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    try {
      const decoded: any = jwtDecode(token);
      if (decoded.exp * 1000 > Date.now()) {
        this.tokenSubject.next(token);
        this.permissionsSubject.next(JSON.parse(localStorage.getItem(PERMISSIONS_KEY) || '[]'));
      } else {
        this.logout();
      }
    } catch {
      this.logout();
    }
  }
}
