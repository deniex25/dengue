import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { mensajeError } from '../../core/errores';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <div class="wrap"><div class="authbox"><div class="card">
      <h2>Ingreso al aplicativo</h2>
      <div class="small">Use su usuario (DNI) y clave. Si olvidó su clave, comuníquese con el administrador.</div>
      <form (ngSubmit)="ingresar()" autocomplete="off">
        <label for="u">Usuario (DNI)</label>
        <input id="u" name="usuario" [(ngModel)]="usuario" autocomplete="username" autocapitalize="off" required />
        <label for="p">Clave</label>
        <div class="clave">
          <input id="p" name="clave" [type]="verClave() ? 'text' : 'password'" [(ngModel)]="clave" autocomplete="current-password" required />
          <button type="button" class="ojo" (click)="verClave.set(!verClave())"
                  [attr.aria-pressed]="verClave()"
                  [attr.aria-label]="verClave() ? 'Ocultar clave' : 'Mostrar clave'">
            @if (verClave()) {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 3l18 18" />
                <path d="M10.6 6.1A10.9 10.9 0 0 1 12 6c6.5 0 10 6 10 6a18.4 18.4 0 0 1-4.2 4.9" />
                <path d="M6.1 6.1C3.6 8 2 12 2 12s3.5 7 10 7a10.7 10.7 0 0 0 4.1-.8" />
                <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
              </svg>
            } @else {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            }
          </button>
        </div>
        @if (error()) { <div class="msg err">{{ error() }}</div> }
        <div class="bar"><button class="btn" type="submit" [disabled]="cargando()">{{ cargando() ? 'Ingresando…' : 'Ingresar' }}</button></div>
      </form>
    </div></div></div>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  usuario = '';
  clave = '';
  readonly verClave = signal(false);
  readonly error = signal('');
  readonly cargando = signal(false);

  ingresar(): void {
    this.error.set('');
    if (!this.usuario.trim() || !this.clave) {
      this.error.set('Ingrese usuario y clave.');
      return;
    }
    this.cargando.set(true);
    this.auth.login(this.usuario.trim(), this.clave).subscribe({
      next: (s) => {
        this.clave = '';
        this.router.navigateByUrl(s.debe_cambiar_clave ? '/cambiar-clave' : '/guia');
      },
      error: (e) => {
        this.cargando.set(false);
        this.error.set(mensajeError(e, 'No se pudo ingresar.'));
      },
    });
  }
}
