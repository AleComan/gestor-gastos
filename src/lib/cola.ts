import { formatearEuros } from './importes';
import type { Categoria, DatosMovimiento, Movimiento, Subcategoria, Tipo } from './tipos';

const CLAVE_COLA = 'libreta.cola';
const CLAVE_DATOS = 'libreta.datos';
const CLAVE_REJILLA = 'libreta.rejilla';
// index.html también la lee, antes de pintar.
const CLAVE_TEMA = 'libreta.tema';

export interface Tema {
  modo: 'sistema' | 'claro' | 'oscuro';
  paleta: 'verde' | 'ciruela' | 'grafito' | 'cafe';
}

export interface DatosGuardados {
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  recientes: Movimiento[];
}

function leer<T>(clave: string, defecto: T): T {
  try {
    return (JSON.parse(localStorage.getItem(clave) ?? 'null') as T | null) ?? defecto;
  } catch {
    return defecto;
  }
}

function escribir(clave: string, valor: unknown): void {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // shortcut: sin almacenamiento la cola solo dura hasta cerrar la app, mejorar si llega a pasar.
  }
}

export function leerTema(): Tema {
  return { modo: 'sistema', paleta: 'verde', ...leer<Partial<Tema>>(CLAVE_TEMA, {}) };
}

export function guardarTema(tema: Tema): void {
  escribir(CLAVE_TEMA, tema);
  window.dispatchEvent(new Event('tema'));
}

/** El id se crea aquí para que repetir una subida nunca duplique el movimiento. */
export function crearId(): string {
  // `randomUUID` no existe fuera de https, como al probar por wifi con `--host`.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function leerCola(): Movimiento[] {
  return leer<Movimiento[]>(CLAVE_COLA, []);
}

export function guardarCola(cola: Movimiento[]): void {
  escribir(CLAVE_COLA, cola);
}

/** Los movimientos cargados más los que aún no se han subido, con la fecha más reciente primero. Si está en los dos sitios manda la cola: puede estar corregido. */
export function fusionarCola(movimientos: Movimiento[], cola: Movimiento[]): Movimiento[] {
  const enCola = new Set(cola.map((m) => m.id));
  return [...[...cola].reverse(), ...movimientos.filter((m) => !enCola.has(m.id))].sort((a, b) =>
    b.fecha.localeCompare(a.fecha),
  );
}

export function corregirEnCola(cola: Movimiento[], id: string, datos: DatosMovimiento): Movimiento[] {
  return cola.map((m) => (m.id === id ? { ...m, ...datos } : m));
}

/** Lo que se cuenta en la fila de cada movimiento de la cola. Con conexión no se dice nada: lo normal es que suba al momento. */
export function etiquetasCola(
  cola: Movimiento[],
  rechazados: string[],
  sinRed: boolean,
): Map<string, string> {
  const etiquetas = new Map<string, string>();
  for (const m of cola) {
    if (rechazados.includes(m.id)) etiquetas.set(m.id, 'No se ha podido subir');
    else if (sinRed) etiquetas.set(m.id, 'En el móvil');
  }
  return etiquetas;
}

/** Cómo nombrar un apunte en un aviso: "Cafés, 2,40 €". */
export function describirApunte(m: Movimiento, categorias: Categoria[]): string {
  const nombre = m.descripcion || categorias.find((c) => c.id === m.categoria_id)?.nombre || 'Un movimiento';
  return `${nombre}, ${formatearEuros(m.importe_centimos)}`;
}

/** Qué categoría ocupa cada hueco de la rejilla. Se queda en el móvil: cada uno aprende la suya. */
export function leerRejilla(tipo: Tipo): string[] {
  return leer<Partial<Record<Tipo, string[]>>>(CLAVE_REJILLA, {})[tipo] ?? [];
}

export function guardarRejilla(tipo: Tipo, huecos: string[]): void {
  escribir(CLAVE_REJILLA, { ...leer<Partial<Record<Tipo, string[]>>>(CLAVE_REJILLA, {}), [tipo]: huecos });
}

export function leerDatos(): DatosGuardados {
  return leer<DatosGuardados>(CLAVE_DATOS, { categorias: [], subcategorias: [], recientes: [] });
}

export function guardarDatos(cambios: Partial<DatosGuardados>): void {
  escribir(CLAVE_DATOS, { ...leerDatos(), ...cambios });
}

/** Al cerrar sesión se olvidan los datos, pero no lo que falta por subir. */
export function olvidarDatos(): void {
  try {
    localStorage.removeItem(CLAVE_DATOS);
  } catch {
    // Sin almacenamiento no hay nada que olvidar.
  }
}
