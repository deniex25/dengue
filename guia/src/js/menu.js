/* CódigoDENGUE · menú lateral (botón de rayitas) y navegación entre opciones. */
(() => {
  'use strict';
  const { $, ui } = CD;
  const drawer = $('drawer');
  const scrim = $('scrim');
  const boton = $('menuBtn');

  function abrir(open) {
    if (open) {
      const tope = Math.max(0, document.querySelector('header').getBoundingClientRect().bottom);
      drawer.style.top = tope + 'px';
      scrim.style.top = tope + 'px';
    }
    document.body.style.overflow = open ? 'hidden' : '';
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    scrim.classList.toggle('hidden', !open);
    boton.setAttribute('aria-expanded', String(open));
    if (window.parent !== window) {
      window.parent.postMessage({ fuente: 'codigodengue', accion: open ? 'menu-abierto' : 'menu-cerrado' }, location.origin);
    }
  }

  function marcar(vista) {
    drawer.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.v === vista));
  }

  /** Cambia de opción: limpia la anterior, muestra la nueva y ejecuta lo que esta necesite al abrirse. */
  function ir(vista) {
    if (ui.vistaActual !== vista) CD.salirDe(ui.vistaActual);
    ui.vistaActual = vista;
    marcar(vista);
    abrir(false);
    ui.mostrar('appMain');
    CD.entrarA(vista);
    if (vista !== 'gotaView') ui.detenerMetronomo();
  }

  ui.cerrarMenu = () => abrir(false);
  ui.marcarMenu = marcar;
  ui.irA = ir;

  boton.addEventListener('click', () => abrir(!drawer.classList.contains('open')));
  scrim.addEventListener('click', () => abrir(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      abrir(false);
      ui.cerrarVisor();
    }
  });
  drawer.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => ir(b.dataset.v)));
  marcar('appMain');

  CD.alCerrarSesion(() => {
    ui.vistaActual = 'appMain';
    marcar('appMain');
  });

  ui.abrirMenu = (open) => abrir(open ?? !drawer.classList.contains('open'));
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.fuente !== 'codigodengue-app') return;
    if (e.data.accion === 'abrir-menu') abrir(true);
    if (e.data.accion === 'cerrar-menu') abrir(false);
    if (e.data.accion === 'ir-vista' && e.data.vista) ir(e.data.vista);
  });
})();
