import { formatearEuros } from './importes';
import type { Categoria, DatosMovimiento, Movimiento, NotaMes, Subcategoria, Tipo } from './tipos';

const CLAVE_COLA = 'libreta.cola';
const CLAVE_DATOS = 'libreta.datos';
const CLAVE_REJILLA = 'libreta.rejilla';
const CLAVE_USUARIO = 'libreta.usuario';

let usuario = '';

/** Lo de cada usuario va en su propia clave, para que quien comparta móvil no vea lo pendiente de otro. */
function clave(base: string): string {
  return usuario ? `${base}.${usuario}` : base;
}

/** Sin id (sesión caducada y sin red) sigue el último que entró, que es el dueño de esa sesión guardada. */
export function usarUsuario(id: string | undefined): void {
  usuario = id ?? leer<string>(CLAVE_USUARIO, '');
  if (!usuario) return;
  escribir(CLAVE_USUARIO, usuario);
  // Lo guardado antes de separar por usuario era del único que había: pasa a ser del primero que entra.
  for (const base of [CLAVE_COLA, CLAVE_DATOS, CLAVE_REJILLA]) {
    try {
      const antiguo = localStorage.getItem(base);
      if (antiguo !== null && localStorage.getItem(clave(base)) === null) {
        localStorage.setItem(clave(base), antiguo);
        localStorage.removeItem(base);
      }
    } catch {
      // Sin almacenamiento no hay nada que mover.
    }
  }
}

/** Lo que espera a subirse. Con `borrado` es un borrado hecho sin red: se borra en el servidor al volver. */
type Pendiente = Movimiento & { borrado?: true };

interface DatosGuardados {
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  recientes: Movimiento[];
  /** Falta en lo guardado por versiones anteriores. */
  notas?: NotaMes[];
}

export function leer<T>(clave: string, defecto: T): T {
  try {
    return (JSON.parse(localStorage.getItem(clave) ?? 'null') as T | null) ?? defecto;
  } catch {
    return defecto;
  }
}

export function escribir(clave: string, valor: unknown): void {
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

export function leerCola(): Pendiente[] {
  return leer<Pendiente[]>(clave(CLAVE_COLA), []);
}

export function guardarCola(cola: Pendiente[]): void {
  escribir(clave(CLAVE_COLA), cola);
}

/** Los movimientos cargados más los que aún no se han subido, con la fecha más reciente primero. Si está en los dos sitios manda la cola: puede estar corregido o borrado. */
export function fusionarCola(movimientos: Movimiento[], cola: Pendiente[]): Movimiento[] {
  const enCola = new Set(cola.map((m) => m.id));
  return [
    ...[...cola].reverse().filter((m) => !m.borrado),
    ...movimientos.filter((m) => !enCola.has(m.id)),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export function corregirEnCola(cola: Pendiente[], id: string, datos: DatosMovimiento): Pendiente[] {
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
  return leer<Partial<Record<Tipo, string[]>>>(clave(CLAVE_REJILLA), {})[tipo] ?? [];
}

export function guardarRejilla(tipo: Tipo, huecos: string[]): void {
  escribir(clave(CLAVE_REJILLA), {
    ...leer<Partial<Record<Tipo, string[]>>>(clave(CLAVE_REJILLA), {}),
    [tipo]: huecos,
  });
}

export function leerDatos(): DatosGuardados {
  return leer<DatosGuardados>(clave(CLAVE_DATOS), { categorias: [], subcategorias: [], recientes: [] });
}

export function guardarDatos(cambios: Partial<DatosGuardados>): void {
  escribir(clave(CLAVE_DATOS), { ...leerDatos(), ...cambios });
}

/** Al cerrar sesión se olvidan los datos, pero no lo que falta por subir. */
export function olvidarDatos(): void {
  try {
    localStorage.removeItem(clave(CLAVE_DATOS));
  } catch {
    // Sin almacenamiento no hay nada que olvidar.
  }
}
