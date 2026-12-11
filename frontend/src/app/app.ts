import { Component, HostListener, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from './core/auth.service';
import { etiquetaRol } from './core/modelos';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly etiquetaRol = etiquetaRol;
  protected readonly menuAbierto = signal(false);
  protected readonly menuClinicoAbierto = signal(false);

  protected readonly enGuia = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.split('?')[0].startsWith('/guia')),
    ),
    { initialValue: this.router.url.split('?')[0].startsWith('/guia') },
  );

  alternarMenu(ev: Event): void {
    ev.stopPropagation();
    this.menuAbierto.update((v) => !v);
    if (this.menuAbierto()) this.cerrarMenuClinico();
  }

  abrirMenuClinico(ev: Event): void {
    ev.stopPropagation();
    ev.preventDefault();
    this.menuAbierto.set(false);
    if (!this.iframeGuia()) return;
    const abrir = !this.menuClinicoAbierto();
    this.menuClinicoAbierto.set(abrir);
    this.enviarAGuia({ accion: abrir ? 'abrir-menu' : 'cerrar-menu' });
  }

  @HostListener('document:click', ['$event'])
  @HostListener('document:keydown.escape')
  cerrarMenus(ev?: Event): void {
    if (ev instanceof MouseEvent) {
      const el = ev.target;
      if (el instanceof Element && el.closest('.hd-acciones')) return;
    }
    this.menuAbierto.set(false);
    this.cerrarMenuClinico();
  }

  @HostListener('window:message', ['$event'])
  mensajeGuia(ev: MessageEvent): void {
    if (ev.origin !== location.origin || ev.data?.fuente !== 'codigodengue') return;
    if (ev.data.accion === 'menu-cerrado') this.menuClinicoAbierto.set(false);
    if (ev.data.accion === 'menu-abierto') this.menuClinicoAbierto.set(true);
  }

  ir(url: string): void {
    this.cerrarMenus();
    this.router.navigateByUrl(url);
  }

  salir(): void {
    this.cerrarMenus();
    this.auth.logout();
  }

  private cerrarMenuClinico(): void {
    if (!this.menuClinicoAbierto()) return;
    this.menuClinicoAbierto.set(false);
    this.enviarAGuia({ accion: 'cerrar-menu' });
  }

  private iframeGuia(): HTMLIFrameElement | null {
    return document.querySelector('iframe[title*="CódigoDENGUE"]') as HTMLIFrameElement | null;
  }

  private enviarAGuia(datos: { accion: string; vista?: string }): void {
    const iframe = this.iframeGuia();
    if (!iframe?.contentWindow) return;
    iframe.contentWindow.postMessage({ fuente: 'codigodengue-app', ...datos }, location.origin);
  }
}