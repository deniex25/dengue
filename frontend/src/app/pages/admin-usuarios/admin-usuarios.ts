import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { mensajeError } from '../../core/errores';
import { Aviso, CUENTA_ADMIN, Cuenta, Rol, etiquetaRol } from '../../core/modelos';
import { UsuariosService } from '../../core/usuarios.service';

type Accion = 'reset' | 'estado';

@Component({
  selector: 'app-admin-usuarios',
  imports: [FormsModule, DatePipe],
  templateUrl: './admin-usuarios.html',
})
export class AdminUsuariosPage implements OnInit {
  private readonly svc = inject(UsuariosService);
  private readonly auth = inject(AuthService);
  protected readonly etiquetaRol = etiquetaRol;
  protected readonly CUENTA_ADMIN = CUENTA_ADMIN;

  dni = '';
  rol: Rol = 'USUARIO';
  readonly porConfirmar = signal<{ dni: string; rol: Rol } | null>(null);
  readonly msgCrear = signal<Aviso | null>(null);
  readonly msgLista = signal<Aviso | null>(null);
  readonly cuentas = signal<Cuenta[]>([]);
  readonly cargando = signal(true);
  /** "accion:usuario" que espera el segundo clic de confirmación (no se usan diálogos del navegador). */
  readonly armado = signal<string | null>(null);

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.svc.listar().subscribe({
      next: (c) => {
        this.cuentas.set(c);
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        this.msgLista.set({ t: mensajeError(e), k: 'err' });
      },
    });
  }

  continuar(): void {
    this.msgCrear.set(null);
    const dni = this.dni.trim();
    if (!/^\d{8}$/.test(dni)) return this.msgCrear.set({ t: 'El DNI debe tener 8 dígitos.', k: 'err' });
    if (this.cuentas().some((c) => c.usuario === dni)) return this.msgCrear.set({ t: 'Ya existe una cuenta con ese DNI.', k: 'err' });
    this.porConfirmar.set({ dni, rol: this.rol });
  }

  confirmar(): void {
    const p = this.porConfirmar();
    if (!p) return;
    this.svc.crear(p.dni, p.rol).subscribe({
      next: () => {
        this.porConfirmar.set(null);
        this.dni = '';
        this.msgCrear.set({ t: `Cuenta activada para el DNI ${p.dni}. Usuario y clave iniciales: el mismo DNI (se cambia en el primer ingreso).`, k: 'ok' });
        this.cargar();
      },
      error: (e) => {
        this.porConfirmar.set(null);
        this.msgCrear.set({ t: mensajeError(e), k: 'err' });
      },
    });
  }

  estaArmado(tipo: Accion, c: Cuenta): boolean {
    return this.armado() === `${tipo}:${c.usuario}`;
  }

  /** Primer clic arma la acción (4 s); el segundo la ejecuta. */
  accion(tipo: Accion, c: Cuenta): void {
    const clave = `${tipo}:${c.usuario}`;
    if (this.armado() !== clave) {
      this.armado.set(clave);
      setTimeout(() => this.armado() === clave && this.armado.set(null), 4000);
      return;
    }
    this.armado.set(null);
    this.msgLista.set(null);
    const peticion: Observable<unknown> =
      tipo === 'reset' ? this.svc.resetearClave(c.usuario) : this.svc.cambiarEstado(c.usuario, !c.activo);
    peticion.subscribe({
      next: (r) => {
        const texto = tipo === 'reset'
          ? (r as { mensaje: string }).mensaje
          : `Cuenta ${c.usuario} ${c.activo ? 'desactivada' : 'activada'}.`;
        this.msgLista.set({ t: texto, k: 'ok' });
        this.cargar();
      },
      error: (e) => this.msgLista.set({ t: mensajeError(e), k: 'err' }),
    });
  }

  esYo(c: Cuenta): boolean {
    return c.usuario === this.auth.sesion()?.usuario;
  }
}
