import { mesDe, sumarMeses } from './fechas';
import type { Categoria, Movimiento, Tipo } from './tipos';

export const MESES_EVOLUCION = 6;

export interface TotalesMes {
  ingresos: number;
  gastos: number;
  balance: number;
  /** Dinero que adelantaste por otras personas: lo pagado menos tu parte. */
  adelantado: number;
}

export function totalesMes(movimientos: Movimiento[], mes: string): TotalesMes {
  let ingresos = 0;
  let gastos = 0;
  let adelantado = 0;
  for (const m of movimientos) {
    if (mesDe(m.fecha) !== mes) continue;
    if (m.tipo === 'ingreso') {
      ingresos += m.importe_centimos;
    } else {
      gastos += m.importe_centimos;
      if (m.pagado_centimos !== null) adelantado += m.pagado_centimos - m.importe_centimos;
    }
  }
  return { ingresos, gastos, balance: ingresos - gastos, adelantado };
}

export interface GastoCategoria {
  categoria: Categoria;
  total: number;
}

export function gastosPorCategoria(
  movimientos: Movimiento[],
  categorias: Categoria[],
  mes: string,
): GastoCategoria[] {
  const totales = new Map<string, number>();
  for (const m of movimientos) {
    if (m.tipo !== 'gasto' || mesDe(m.fecha) !== mes) continue;
    totales.set(m.categoria_id, (totales.get(m.categoria_id) ?? 0) + m.importe_centimos);
  }
  return categorias
    .filter((c) => (totales.get(c.id) ?? 0) > 0)
    .map((categoria) => ({ categoria, total: totales.get(categoria.id)! }))
    .sort((a, b) => b.total - a.total);
}

/** Objetivo de la regla 50/30/20 sobre los ingresos: necesidades, deseos y ahorro. */
export const OBJETIVO_503020 = { necesidades: 50, deseos: 30, ahorro: 20 } as const;

export interface Reparto503020 {
  ingresos: number;
  /** Fijos y necesidades. */
  necesidades: number;
  deseos: number;
  /** Gastos sin tipo: no cuentan en necesidades ni en deseos. */
  sinClasificar: number;
  /** Lo que sobra de los ingresos; negativo si gastas más de lo que ingresas. */
  ahorro: number;
}

export function reparto503020(movimientos: Movimiento[], mes: string): Reparto503020 {
  const r = { ingresos: 0, necesidades: 0, deseos: 0, sinClasificar: 0, ahorro: 0 };
  for (const m of movimientos) {
    if (mesDe(m.fecha) !== mes) continue;
    if (m.tipo === 'ingreso') r.ingresos += m.importe_centimos;
    else if (m.tipo_gasto === 'deseo') r.deseos += m.importe_centimos;
    else if (m.tipo_gasto) r.necesidades += m.importe_centimos;
    else r.sinClasificar += m.importe_centimos;
  }
  r.ahorro = r.ingresos - r.necesidades - r.deseos - r.sinClasificar;
  return r;
}

/** Porcentaje entero para mostrar; un gasto pequeño no aparece como "0 %". */
export function textoPorcentaje(valor: number, total: number): string {
  const porcentaje = (valor / total) * 100;
  return porcentaje > 0 && porcentaje < 1 ? '<1 %' : `${Math.round(porcentaje)} %`;
}

export interface PuntoEvolucion {
  mes: string;
  ingresos: number;
  gastos: number;
}

/** Los últimos `n` meses hasta `mes` incluido, en orden cronológico. */
export function evolucion(movimientos: Movimiento[], mes: string, n: number): PuntoEvolucion[] {
  return Array.from({ length: n }, (_, i) => {
    const actual = sumarMeses(mes, i - n + 1);
    const { ingresos, gastos } = totalesMes(movimientos, actual);
    return { mes: actual, ingresos, gastos };
  });
}

/** Redondea hacia arriba a un valor limpio para el eje: 1, 2, 2,5, 5 o 10 por una potencia de 10. */
export function techoEje(valor: number): number {
  if (valor <= 0) return 0;
  const potencia = 10 ** Math.floor(Math.log10(valor));
  const paso = [1, 2, 2.5, 5, 10].find((p) => p * potencia >= valor)!;
  return paso * potencia;
}

/** Ordena las categorías por nombre, con las "Otros..." al final. */
export function ordenarCategorias(categorias: Categoria[]): Categoria[] {
  const esOtros = (c: Categoria) => (c.nombre.startsWith('Otros') ? 1 : 0);
  return [...categorias].sort((a, b) => esOtros(a) - esOtros(b) || a.nombre.localeCompare(b.nombre, 'es'));
}

const MOVIMIENTOS_RECIENTES = 100;
const USOS_MINIMOS = 2;

/** Ids de las categorías más usadas en los últimos movimientos del tipo dado, de más a menos. Pide al menos dos usos. */
export function categoriasFrecuentes(movimientos: Movimiento[], tipo: Tipo, cuantas = 4): string[] {
  const usos = new Map<string, number>();
  movimientos
    .filter((m) => m.tipo === tipo)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, MOVIMIENTOS_RECIENTES)
    .forEach((m) => usos.set(m.categoria_id, (usos.get(m.categoria_id) ?? 0) + 1));
  return [...usos]
    .filter(([, n]) => n >= USOS_MINIMOS)
    .sort((a, b) => b[1] - a[1])
    .slice(0, cuantas)
    .map(([id]) => id);
}

/** Lo que más se repite en una categoría, en céntimos: a igualdad, lo más reciente. Sin recurrentes ni gastos con parte, porque ahí el importe no es lo que se teclea. */
export function importesHabituales(movimientos: Movimiento[], categoriaId: string, cuantos = 2): number[] {
  const usos = new Map<number, number>();
  movimientos
    .filter((m) => m.categoria_id === categoriaId && !m.recurrente_id && m.pagado_centimos === null)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, MOVIMIENTOS_RECIENTES)
    .forEach((m) => usos.set(m.importe_centimos, (usos.get(m.importe_centimos) ?? 0) + 1));
  return [...usos]
    .filter(([, n]) => n >= USOS_MINIMOS)
    .sort((a, b) => b[1] - a[1])
    .slice(0, cuantos)
    .map(([centimos]) => centimos);
}
