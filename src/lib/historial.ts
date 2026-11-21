import { mesDe } from './fechas';
import { formatearEuros } from './importes';
import type { Categoria, Movimiento, Subcategoria } from './tipos';

interface Filtros {
  /** Null busca en todos los meses. */
  mes: string | null;
  categoriaId: string | null;
  busqueda: string;
  categorias: Categoria[];
  subcategorias: Subcategoria[];
}

/** Sin mayúsculas ni acentos, para que "cafe" encuentre "Cafés". */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** Los movimientos del mes que cumplen los filtros. La búsqueda mira nota, categoría, subcategoría e importe. */
export function filtrarHistorial(movimientos: Movimiento[], filtros: Filtros): Movimiento[] {
  const { mes, categoriaId, categorias, subcategorias } = filtros;
  const nombres = new Map([...categorias, ...subcategorias].map((x) => [x.id, x.nombre]));
  const busqueda = normalizar(filtros.busqueda.trim());
  return movimientos.filter((m) => {
    if (mes && mesDe(m.fecha) !== mes) return false;
    if (categoriaId && m.categoria_id !== categoriaId) return false;
    if (!busqueda) return true;
    const texto = [
      m.descripcion,
      nombres.get(m.categoria_id),
      nombres.get(m.subcategoria_id ?? ''),
      formatearEuros(m.importe_centimos),
    ].join(' ');
    return normalizar(texto).includes(busqueda);
  });
}

interface DiaHistorial {
  fecha: string;
  movimientos: Movimiento[];
  gastos: number;
}

/** Lo cargado de todos los meses más lo que ya tiene la pantalla, que manda: puede estar recién corregido o sin subir. */
export function unirConTodos(movimientos: Movimiento[], todos: Movimiento[]): Movimiento[] {
  const ids = new Set(movimientos.map((m) => m.id));
  return [...movimientos, ...todos.filter((m) => !ids.has(m.id))].sort((a, b) =>
    b.fecha.localeCompare(a.fecha),
  );
}

/** Agrupa por día conservando el orden. Solo suma la parte del usuario. */
export function agruparPorDia(movimientos: Movimiento[]): DiaHistorial[] {
  const dias = new Map<string, DiaHistorial>();
  for (const m of movimientos) {
    const dia = dias.get(m.fecha) ?? { fecha: m.fecha, movimientos: [], gastos: 0 };
    dia.movimientos.push(m);
    if (m.tipo === 'gasto') dia.gastos += m.importe_centimos;
    dias.set(m.fecha, dia);
  }
  return [...dias.values()];
}
