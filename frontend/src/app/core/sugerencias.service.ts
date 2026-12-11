import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { Sugerencia, VistaSugerencia } from './modelos';

@Injectable({ providedIn: 'root' })
export class SugerenciasService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/sugerencias`;

  enviar(texto: string, vista: VistaSugerencia) {
    return this.http.post<Sugerencia>(this.api, { texto, vista });
  }

  listar(filtro?: { desde?: string; hasta?: string }) {
    let params = new HttpParams();
    if (filtro?.desde) params = params.set('desde', filtro.desde);
    if (filtro?.hasta) params = params.set('hasta', filtro.hasta);
    return this.http.get<Sugerencia[]>(this.api, { params });
  }

  marcarLeida(id: number, leida: boolean) {
    return this.http.patch<Sugerencia>(`${this.api}/${id}/lectura`, { leida });
  }
}