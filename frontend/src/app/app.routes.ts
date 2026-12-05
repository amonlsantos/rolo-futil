import { Routes } from '@angular/router';
import { AuthGuard } from './core/auth/auth.guard';
import { PermissionGuard } from './core/auth/permission.guard';
import { Permission } from './shared/models/permission.enum';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/public/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'posts',
    loadComponent: () =>
      import('./features/public/post-list/post-list.component').then(m => m.PostListComponent)
  },
  {
    path: 'posts/:id',
    loadComponent: () =>
      import('./features/public/post-detail/post-detail.component').then(m => m.PostDetailComponent)
  },
  {
    path: 'sobre',
    loadComponent: () =>
      import('./features/public/about/about.component').then(m => m.AboutComponent)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'writer/drafts',
    canActivate: [AuthGuard, PermissionGuard],
    data: { permission: Permission.POST_CREATE },
    loadComponent: () =>
      import('./features/writer/drafts/drafts.component').then(m => m.DraftsComponent)
  },
  {
    path: 'writer/create',
    canActivate: [AuthGuard, PermissionGuard],
    data: { permission: Permission.POST_CREATE },
    loadComponent: () =>
      import('./features/writer/create-post/create-post.component').then(m => m.CreatePostComponent)
  },
  {
    path: 'editor/posts',
    canActivate: [AuthGuard, PermissionGuard],
    data: { permission: Permission.POST_PUBLISH },
    loadComponent: () =>
      import('./features/editor/all-posts/all-posts.component').then(m => m.AllPostsComponent)
  },
  {
    path: 'editor/tags',
    canActivate: [AuthGuard, PermissionGuard],
    data: { permission: Permission.TAXONOMY_MANAGE },
    loadComponent: () =>
      import('./features/editor/taxonomy/taxonomy.component').then(m => m.TaxonomyComponent)
  },
  {
    path: 'admin/users',
    canActivate: [AuthGuard, PermissionGuard],
    data: { permission: Permission.USER_ROLE_MANAGE },
    loadComponent: () =>
      import('./features/admin/user-management/user-management.component').then(m => m.UserManagementComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
