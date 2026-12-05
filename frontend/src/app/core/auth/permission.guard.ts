import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';
import { Permission } from '../../shared/models/permission.enum';

/** Libera a rota se o usuário tiver a permissão em `data.permission`. Só UX: a API valida de novo. */
@Injectable({ providedIn: 'root' })
export class PermissionGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean | UrlTree {
    const required = route.data['permission'] as Permission | undefined;
    if (!required) return true;
    if (this.auth.hasPermission(required)) return true;
    return this.router.parseUrl('/');
  }
}
