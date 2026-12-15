import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { unsavedGuard } from './core/services/unsaved.service';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/shell/shell.component').then(m => m.ShellComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/shell/dashboard.component').then(m => m.DashboardComponent),
      },
      {
        path: 'portada',
        loadComponent: () =>
          import('./features/hero/hero-editor.component').then(m => m.HeroEditorComponent),
      },
      {
        path: 'sections/nueva',
        loadComponent: () =>
          import('./features/sections/section-create.component').then(m => m.SectionCreateComponent),
      },
      {
        path: 'galeria/nueva',
        data: { gallery: true },
        loadComponent: () =>
          import('./features/sections/section-create.component').then(m => m.SectionCreateComponent),
      },
      {
        path: 'sections/:id',
        canDeactivate: [unsavedGuard],
        loadComponent: () =>
          import('./features/sections/section-editor.component').then(m => m.SectionEditorComponent),
      },
      {
        path: 'pagina/:slug',
        canDeactivate: [unsavedGuard],
        loadComponent: () =>
          import('./features/articles/article-editor.component').then(m => m.ArticleEditorComponent),
      },
      {
        path: 'administradores',
        loadComponent: () =>
          import('./features/administradores/administradores.component').then(m => m.AdministradoresComponent),
      },
    ],
  },
  { path: '', redirectTo: '/admin', pathMatch: 'full' },
  { path: '**', redirectTo: '/admin' },
];
