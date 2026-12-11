export type Rol = 'ADMIN' | 'USUARIO';

export interface Sesion {
  token: string;
  usuario: string;
  rol: Rol;
  debe_cambiar_clave: boolean;
}

export interface Cuenta {
  usuario: string;
  rol: Rol;
  activo: boolean;
  debe_cambiar_clave: boolean;
  bloqueado: boolean;
  ultimo_acceso: string | null;
  fecha_creacion: string | null;
  creado_por: string | null;
}

export type VistaSugerencia =
  | 'MANEJO'
  | 'VADEMECUM'
  | 'ENFERMERIA'
  | 'FRASCOS'
  | 'TAP'
  | 'NORMA';

const ETIQUETAS_VISTA = {
  MANEJO: 'Manejo Dengue',
  VADEMECUM: 'Vademécum',
  ENFERMERIA: 'Calculador de Enfermería',
  FRASCOS: 'Planificador de Frascos',
  TAP: 'Verificador Tap-to-Drop',
  NORMA: 'Norma Técnica',
  DATOS: 'Manejo Dengue · 1 · Datos',
  CLASIFICACION: 'Manejo Dengue · 2 · Clasificación',
  PLAN: 'Manejo Dengue · 3 · Plan de manejo',
} as const;

export const VISTAS_SUGERENCIA: { id: VistaSugerencia; etiqueta: string }[] = [
  { id: 'MANEJO', etiqueta: ETIQUETAS_VISTA.MANEJO },
  { id: 'VADEMECUM', etiqueta: ETIQUETAS_VISTA.VADEMECUM },
  { id: 'ENFERMERIA', etiqueta: ETIQUETAS_VISTA.ENFERMERIA },
  { id: 'FRASCOS', etiqueta: ETIQUETAS_VISTA.FRASCOS },
  { id: 'TAP', etiqueta: ETIQUETAS_VISTA.TAP },
  { id: 'NORMA', etiqueta: ETIQUETAS_VISTA.NORMA },
];

export const IDS_VISTA_SUGERENCIA = new Set<string>([...VISTAS_SUGERENCIA.map((v) => v.id), 'DATOS', 'CLASIFICACION', 'PLAN']);

export const etiquetaVista = (vista: string): string =>
  (ETIQUETAS_VISTA as Record<string, string>)[vista] ?? vista;

export interface Sugerencia {
  id: number;
  fecha: string;
  usuario: string;
  texto: string;
  vista: string;
  leida: boolean;
}

/** Mensaje para el usuario: ok (verde) o err (rojo). */
export interface Aviso {
  t: string;
  k: 'ok' | 'err';
}

/** Cuenta inicial del sistema: no se resetea desde la administración. */
export const CUENTA_ADMIN = 'admin';

export const etiquetaRol = (rol: Rol): string => (rol === 'ADMIN' ? 'Administrador' : 'Usuario');
