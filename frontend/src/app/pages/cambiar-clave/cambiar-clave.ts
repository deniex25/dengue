import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { mensajeError } from '../../core/errores';

@Component({
  selector: 'app-cambiar-clave',
  imports: [FormsModule],
  template: `
    <div class="wrap"><div class="authbox"><div class="card">
      <h2>{{ obligado ? 'Cambie su clave' : 'Cambiar clave' }}</h2>
      @if (obligado) { <div class="msg info">Es su primer ingreso o su clave fue restablecida: debe cambiarla para continuar.</div> }
      <form (ngSubmit)="guardar()" autocomplete="off">
        <label for="a">Clave actual{{ obligado ? ' (su DNI)' : '' }}</label>
        <input id="a" name="actual" type="password" [(ngModel)]="actual" autocomplete="current-password" />
        <label for="n">Nueva clave</label>
        <input id="n" name="nueva" type="password" [(ngModel)]="nueva" autocomplete="new-password" />
        <label for="n2">Repita la nueva clave</label>
        <input id="n2" name="nueva2" type="password" [(ngModel)]="nueva2" autocomplete="new-password" />
        <div class="small" style="margin-top:6px">Mínimo 8 caracteres, con letras y números, y distinta de su DNI.</div>
        @if (error()) { <div class="msg err">{{ error() }}</div> }
        @if (ok()) { <div class="msg ok">{{ ok() }}</div> }
        <div class="bar">
          <button class="btn" type="submit" [disabled]="cargando()">Guardar clave</button>
          @if (!obligado) { <button class="btn sec" type="button" (click)="volver()">Cancelar</button> }
        </div>
      </form>
    </div></div></div>
  `,
})
export class CambiarClavePage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly obligado = this.auth.debeCambiar();
  actual = '';
  nueva = '';
  nueva2 = '';
  readonly error = signal('');
  readonly ok = signal('');
  readonly cargando = signal(false);

  guardar(): void {
    this.error.set('');
    if (!this.actual || !this.nueva) return this.error.set('Complete todos los campos.');
    if (this.nueva !== this.nueva2) return this.error.set('Las dos claves nuevas no coinciden.');
    this.cargando.set(true);
    this.auth.cambiarClave(this.actual, this.nueva).subscribe({
      next: () => {
        this.ok.set('Clave actualizada.');
        setTimeout(() => this.router.navigateByUrl('/guia'), 700);
      },
      error: (e) => {
        this.cargando.set(false);
        this.error.set(mensajeError(e));
      },
    });
  }

  volver(): void {
    this.router.navigateByUrl('/guia');
  }
}
