import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { Cuenta, Rol } from './modelos';

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/usuarios`;

  private url(usuario: string, accion: string): string {
    return `${this.api}/${encodeURIComponent(usuario)}/${accion}`;
  }

  listar() {
    return this.http.get<Cuenta[]>(this.api);
  }

  crear(dni: string, rol: Rol) {
    return this.http.post<Cuenta>(this.api, { dni, rol });
  }

  resetearClave(usuario: string) {
    return this.http.post<{ mensaje: string }>(this.url(usuario, 'resetear-clave'), {});
  }

  cambiarEstado(usuario: string, activo: boolean) {
    return this.http.patch<Cuenta>(this.url(usuario, 'estado'), { activo });
  }
}
