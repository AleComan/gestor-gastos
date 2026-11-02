import type { Categoria, Movimiento, Subcategoria } from './tipos';

const CLAVE_COLA = 'libreta.cola';
const CLAVE_DATOS = 'libreta.datos';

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

/** Los movimientos cargados más los que aún no se han subido, con la fecha más reciente primero. */
export function fusionarCola(movimientos: Movimiento[], cola: Movimiento[]): Movimiento[] {
  const cargados = new Set(movimientos.map((m) => m.id));
  return [...cola.filter((m) => !cargados.has(m.id)).reverse(), ...movimientos].sort((a, b) =>
    b.fecha.localeCompare(a.fecha),
  );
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
