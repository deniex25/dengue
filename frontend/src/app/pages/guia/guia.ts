import { Component, HostListener, computed, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { IDS_VISTA_SUGERENCIA } from '../../core/modelos';

/** Acciones que la guía pide desde su menú de engranaje (ver guia/src/js/cuentas.js). */
type AccionGuia = 'cambiar-clave' | 'admin-usuarios' | 'sugerencias' | 'salir';

/**
 * La calculadora clínica (cálculos y plan de manejo según la NTS 211) se sirve desde public/guia/index.html,
 * que se genera con guia/build.py. Todo el cálculo ocurre en el navegador: no se envían datos del paciente
 * al servidor. En modo integrado la guía no pide ingreso: la sesión es la de esta aplicación.
 */
@Component({
  selector: 'app-guia',
  template: `<iframe [src]="url()" title="CódigoDENGUE · Calculadora Clínica para la atención del Dengue"></iframe>`,
  styles: [`
    :host{display:flex;flex:1;flex-direction:column;min-height:0}
    iframe{display:block;width:100%;flex:1;min-height:0;border:0;background:var(--bg)}
  `],
})
export class GuiaPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly url = computed(() => {
    const s = this.auth.sesion();
    const datos = new URLSearchParams({ embebido: '1', usuario: s?.usuario ?? '', rol: s?.rol ?? 'USUARIO' });
    return this.sanitizer.bypassSecurityTrustResourceUrl(`guia/index.html?${datos}`);
  });

  @HostListener('window:message', ['$event'])
  recibir(ev: MessageEvent): void {
    if (ev.origin !== location.origin || ev.data?.fuente !== 'codigodengue') return;
    const accion = ev.data.accion as AccionGuia;
    if (accion === 'salir') this.auth.logout();
    else if (accion === 'cambiar-clave') this.router.navigateByUrl('/cambiar-clave');
    else if (accion === 'admin-usuarios' && this.auth.esAdmin()) this.router.navigateByUrl('/admin/usuarios');
    else if (accion === 'sugerencias') {
      const vista = ev.data.vista;
      const ok = typeof vista === 'string' && IDS_VISTA_SUGERENCIA.has(vista);
      this.router.navigate(['/sugerencias'], { queryParams: ok ? { vista } : {} });
    }
  }
}
