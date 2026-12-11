import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Sesion } from './modelos';

const CLAVE_SESION = 'dengue_sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly api = `${environment.apiUrl}/auth`;

  readonly sesion = signal<Sesion | null>(this.leer());
  readonly conectado = computed(() => this.sesion() !== null);
  readonly esAdmin = computed(() => this.sesion()?.rol === 'ADMIN');
  readonly debeCambiar = computed(() => !!this.sesion()?.debe_cambiar_clave);

  get token(): string | null {
    return this.sesion()?.token ?? null;
  }

  login(usuario: string, clave: string): Observable<Sesion> {
    return this.http.post<Sesion>(`${this.api}/login`, { usuario, clave }).pipe(tap((s) => this.guardar(s)));
  }

  cambiarClave(clave_actual: string, clave_nueva: string): Observable<Sesion> {
    return this.http
      .post<Sesion>(`${this.api}/cambiar-clave`, { clave_actual, clave_nueva })
      .pipe(tap((s) => this.guardar(s)));
  }

  logout(): void {
    this.guardar(null);
    this.router.navigateByUrl('/login');
  }

  private guardar(s: Sesion | null): void {
    this.sesion.set(s);
    try {
      if (s) sessionStorage.setItem(CLAVE_SESION, JSON.stringify(s));
      else sessionStorage.removeItem(CLAVE_SESION);
    } catch {
      /* almacenamiento no disponible: la sesión vive en memoria */
    }
  }

  private leer(): Sesion | null {
    try {
      const texto = sessionStorage.getItem(CLAVE_SESION);
      return texto ? (JSON.parse(texto) as Sesion) : null;
    } catch {
      return null;
    }
  }
}
