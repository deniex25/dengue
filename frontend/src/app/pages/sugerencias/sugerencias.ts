import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { mensajeError } from '../../core/errores';
import {
  Aviso,
  IDS_VISTA_SUGERENCIA,
  Sugerencia,
  VISTAS_SUGERENCIA,
  VistaSugerencia,
  etiquetaVista,
} from '../../core/modelos';
import { SugerenciasService } from '../../core/sugerencias.service';

function motivoNoGrabo(e: unknown): string {
  const err = e as HttpErrorResponse;
  if (!err || err.status === 0) {
    return 'No se grabó. El navegador no recibió respuesta del API (código 0). Deje abierta la ventana negra del backend y compruebe que IIS reenvía /api al puerto 8000.';
  }
  const detalle = err.error?.detail;
  let motivo = '';
  if (typeof detalle === 'string') motivo = detalle;
  else if (Array.isArray(detalle)) {
    motivo = detalle.map((d: { msg?: string }) => (typeof d?.msg === 'string' ? d.msg : JSON.stringify(d))).join(' ');
  } else if (typeof err.error === 'string') motivo = err.error.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  else if (err.error) motivo = JSON.stringify(err.error);
  if (motivo.length > 280) motivo = motivo.slice(0, 280) + '…';
  const codigo = `Código HTTP ${err.status}${err.statusText ? ' ' + err.statusText : ''}.`;
  if (err.status === 404) return `No se grabó. ${codigo} El API no tiene la ruta /api/sugerencias: falta copiar el backend nuevo y reiniciar INICIAR.bat.`;
  if (err.status === 405) return `No se grabó. ${codigo} IIS no dejó pasar el envío (POST). Revise el proxy de /api en web.config.`;
  if (err.status === 401) return `No se grabó. ${codigo} La sesión no es válida. Vuelva a ingresar.`;
  return motivo ? `No se grabó. ${codigo} ${motivo}` : `No se grabó. ${codigo} El servidor no envió el motivo.`;
}

@Component({
  selector: 'app-sugerencias',
  imports: [FormsModule, DatePipe, RouterLink],
  templateUrl: './sugerencias.html',
})
export class SugerenciasPage implements OnInit, OnDestroy {
  private readonly svc = inject(SugerenciasService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly vistas = VISTAS_SUGERENCIA;
  protected readonly etiquetaVista = etiquetaVista;

  texto = '';
  vista: VistaSugerencia | '' = '';
  desde = '';
  hasta = '';
  readonly enviando = signal(false);
  readonly msg = signal<Aviso | null>(null);
  readonly lista = signal<Sugerencia[]>([]);
  readonly cargando = signal(false);
  readonly msgLista = signal<Aviso | null>(null);
  private navegacion?: Subscription;

  ngOnInit(): void {
    const pedida = this.route.snapshot.queryParamMap.get('vista');
    if (pedida && IDS_VISTA_SUGERENCIA.has(pedida)) this.vista = pedida as VistaSugerencia;
    if (this.auth.esAdmin()) this.buscar();
    this.navegacion = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => {
        if (this.router.url.split('?')[0] === '/sugerencias' && this.auth.esAdmin()) this.buscar();
      });
  }

  ngOnDestroy(): void {
    this.navegacion?.unsubscribe();
  }

  enviar(): void {
    this.msg.set(null);
    const texto = this.texto.trim().replace(/\s+/g, ' ');
    if (!this.vista) {
      this.msg.set({ t: 'Indique la opción del menú a la que se refiere la sugerencia.', k: 'err' });
      return;
    }
    if (texto.length < 10) {
      this.msg.set({ t: 'La sugerencia debe tener al menos 10 caracteres.', k: 'err' });
      return;
    }
    this.enviando.set(true);
    this.svc.enviar(texto, this.vista).subscribe({
      next: () => {
        this.texto = '';
        this.enviando.set(false);
        this.msg.set({ t: 'Sugerencia enviada. El administrador la revisará.', k: 'ok' });
        if (this.auth.esAdmin()) this.buscar();
      },
      error: (e) => {
        this.enviando.set(false);
        this.msg.set({ t: motivoNoGrabo(e), k: 'err' });
      },
    });
  }

  buscar(): void {
    this.msgLista.set(null);
    if (this.desde && this.hasta && this.desde > this.hasta) {
      this.msgLista.set({ t: 'La fecha «desde» no puede ser posterior a «hasta».', k: 'err' });
      return;
    }
    this.cargando.set(true);
    this.svc.listar({ desde: this.desde || undefined, hasta: this.hasta || undefined }).subscribe({
      next: (filas) => {
        this.lista.set(filas);
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        this.msgLista.set({ t: mensajeError(e), k: 'err' });
      },
    });
  }

  limpiarFiltro(): void {
    this.desde = '';
    this.hasta = '';
    this.buscar();
  }

  marcar(s: Sugerencia): void {
    this.msgLista.set(null);
    this.svc.marcarLeida(s.id, !s.leida).subscribe({
      next: () => this.buscar(),
      error: (e) => this.msgLista.set({ t: mensajeError(e), k: 'err' }),
    });
  }
}