import { Routes } from '@angular/router';
import { adminGuard, cambioGuard, invitadoGuard, sesionGuard } from './core/guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'CódigoDENGUE · Ingreso',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./pages/login/login').then((m) => m.LoginPage),
  },
  {
    path: 'cambiar-clave',
    title: 'CódigoDENGUE · Cambiar clave',
    canActivate: [cambioGuard],
    loadComponent: () => import('./pages/cambiar-clave/cambiar-clave').then((m) => m.CambiarClavePage),
  },
  {
    path: 'guia',
    title: 'CódigoDENGUE · Calculadora Clínica para la atención del Dengue',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/guia/guia').then((m) => m.GuiaPage),
  },
  {
    path: 'sugerencias',
    title: 'CódigoDENGUE · Buzón de sugerencias',
    canActivate: [sesionGuard],
    loadComponent: () => import('./pages/sugerencias/sugerencias').then((m) => m.SugerenciasPage),
  },
  {
    path: 'admin/usuarios',
    title: 'CódigoDENGUE · Administrar cuentas',
    canActivate: [sesionGuard, adminGuard],
    loadComponent: () => import('./pages/admin-usuarios/admin-usuarios').then((m) => m.AdminUsuariosPage),
  },
  { path: '**', redirectTo: 'guia' },
];
