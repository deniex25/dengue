import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Requiere sesión; si debe cambiar la clave, lo lleva a esa pantalla. */
export const sesionGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.conectado()) return router.parseUrl('/login');
  if (auth.debeCambiar()) return router.parseUrl('/cambiar-clave');
  return true;
};

/** Pantalla de cambio de clave: solo con sesión iniciada. */
export const cambioGuard: CanActivateFn = () =>
  inject(AuthService).conectado() || inject(Router).parseUrl('/login');

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return (auth.esAdmin() && !auth.debeCambiar()) || inject(Router).parseUrl('/guia');
};

export const invitadoGuard: CanActivateFn = () =>
  !inject(AuthService).conectado() || inject(Router).parseUrl('/guia');
