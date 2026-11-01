import { mesDe, sumarMeses } from './fechas';
import type { Categoria, Movimiento } from './tipos';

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
