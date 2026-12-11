'use strict';
/**
 * CódigoDENGUE · núcleo compartido.
 * Utilidades comunes y el registro con el que cada módulo se engancha a la navegación,
 * en lugar de variables globales sueltas.
 */
const CD = (() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** Número con formato peruano de la app (coma decimal), redondeado a d decimales; '—' si no hay dato. */
  const f = (n, d = 0) => {
    if (n === null || isNaN(n)) return '—';
    const p = Math.pow(10, d);
    return (Math.round(n * p) / p).toLocaleString('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: d });
  };
  /** Lee un campo numérico aceptando coma o punto decimal; null si está vacío o no es número. */
  const leerNumero = (id) => {
    const v = parseFloat(String($(id).value).replace(',', '.'));
    return isFinite(v) ? v : null;
  };

  /** Opciones del menú lateral, en el orden en que se limpian al cerrar sesión. */
  const VISTAS = ['appMain', 'vadeView', 'gotaView', 'frascoView', 'tapView', 'normaView'];
  const ganchos = { salir: {}, entrar: {}, cierre: [] };
  const agregar = (tabla, vista, fn) => (tabla[vista] = tabla[vista] || []).push(fn);
  const correr = (lista) => (lista || []).forEach((fn) => fn());

  return {
    $,
    esc,
    f,
    leerNumero,
    VISTAS,
    /** Estado y acciones de la interfaz que publican los módulos (cuentas.js, menu.js, enfermeria.js…). */
    ui: {
      vistaActual: 'appMain',
      mostrar() {},
      cerrarMenu() {},
      marcarMenu() {},
      detenerMetronomo() {},
      cerrarVisor() {},
    },
    /** Se ejecuta al dejar una opción del menú: sus datos no pasan a la siguiente. */
    alSalir: (vista, fn) => agregar(ganchos.salir, vista, fn),
    /** Se ejecuta al abrir una opción del menú. */
    alEntrar: (vista, fn) => agregar(ganchos.entrar, vista, fn),
    alCerrarSesion: (fn) => ganchos.cierre.push(fn),
    salirDe: (vista) => correr(ganchos.salir[vista]),
    entrarA: (vista) => correr(ganchos.entrar[vista]),
    limpiarTodo() {
      VISTAS.forEach((v) => correr(ganchos.salir[v]));
      correr(ganchos.cierre);
    },
  };
})();
