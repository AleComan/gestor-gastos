import { diaAnterior, diasDelMes, mesDe, sumarMeses } from './fechas';
import type { Categoria, Movimiento, Tipo, Viaje } from './tipos';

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

/** Lo gastado el mes anterior. Si `mes` es el que está en curso, solo hasta el mismo día: con el mes entero siempre parecería que gastas menos. */
export function gastosMesAnterior(movimientos: Movimiento[], mes: string, dia: string): number {
  const anterior = sumarMeses(mes, -1);
  // Un día que no existe en el mes anterior (31 de febrero) abarca el mes entero al comparar como texto.
  const hasta = mes === mesDe(dia) ? `${anterior}-${dia.slice(8)}` : `${anterior}-31`;
  let total = 0;
  for (const m of movimientos) {
    if (m.tipo === 'gasto' && mesDe(m.fecha) === anterior && m.fecha <= hasta) total += m.importe_centimos;
  }
  return total;
}

export interface GastoCategoria {
  categoria: Categoria;
  total: number;
}

/** `periodo` es un mes ("2026-11") o un año ("2026"): vale cualquier comienzo de fecha. */
export function gastosPorCategoria(
  movimientos: Movimiento[],
  categorias: Categoria[],
  periodo: string,
): GastoCategoria[] {
  const totales = new Map<string, number>();
  for (const m of movimientos) {
    if (m.tipo !== 'gasto' || !m.fecha.startsWith(periodo)) continue;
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

export interface ResumenAnual {
  /** Los 12 meses del año, enero primero. */
  meses: PuntoEvolucion[];
  ingresos: number;
  gastos: number;
  /** Ingresos menos gastos del año. */
  ahorro: number;
  /** Meses que cuentan para la media: los 12, o los ya empezados si es el año en curso. */
  mesesContados: number;
  mediaMensual: number;
  /** El mes de más gasto; null si no hay gastos. */
  mesMasCaro: string | null;
  porCategoria: GastoCategoria[];
}

/** `mesActual` ("2026-11") decide cuántos meses del año cuentan para la media. */
export function resumenAnual(
  movimientos: Movimiento[],
  categorias: Categoria[],
  año: number,
  mesActual: string,
): ResumenAnual {
  const meses = evolucion(movimientos, `${año}-12`, 12);
  const gastos = meses.reduce((t, m) => t + m.gastos, 0);
  const ingresos = meses.reduce((t, m) => t + m.ingresos, 0);
  const añoActual = Number(mesActual.slice(0, 4));
  const mesesContados = año < añoActual ? 12 : año === añoActual ? Number(mesActual.slice(5)) : 0;
  const masCaro = meses.reduce((max, m) => (m.gastos > max.gastos ? m : max));
  return {
    meses,
    ingresos,
    gastos,
    ahorro: ingresos - gastos,
    mesesContados,
    mediaMensual: mesesContados > 0 ? Math.round(gastos / mesesContados) : 0,
    mesMasCaro: masCaro.gastos > 0 ? masCaro.mes : null,
    porCategoria: gastosPorCategoria(movimientos, categorias, String(año)),
  };
}

/** El último mes que enseña el gráfico: no se mueve mientras el mes elegido siga dentro, y si sale, lo justo para que entre. */
export function finVentana(fin: string, mes: string, n: number): string {
  if (mes > fin) return mes;
  return mes < sumarMeses(fin, 1 - n) ? sumarMeses(mes, n - 1) : fin;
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
  return [...usosRecientes(movimientos, tipo)]
    .filter(([, n]) => n >= USOS_MINIMOS)
    .sort((a, b) => b[1] - a[1])
    .slice(0, cuantas)
    .map(([id]) => id);
}

function usosRecientes(movimientos: Movimiento[], tipo: Tipo): Map<string, number> {
  const usos = new Map<string, number>();
  movimientos
    .filter((m) => m.tipo === tipo)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, MOVIMIENTOS_RECIENTES)
    .forEach((m) => usos.set(m.categoria_id, (usos.get(m.categoria_id) ?? 0) + 1));
  return usos;
}

/** Cuántos usos más necesita una categoría para quitarle el hueco a otra: un gasto suelto no mueve la rejilla. */
const MARGEN_CAMBIO_HUECO = 2;

/**
 * Las categorías de la rejilla, hueco a hueco. Cada una conserva su sitio para que el pulgar lo aprenda:
 * una nueva solo entra si se usa bastante más que la menos usada, y ocupa exactamente su hueco.
 */
export function huecosRejilla(
  anterior: string[],
  movimientos: Movimiento[],
  tipo: Tipo,
  disponibles: string[],
  huecos: number,
): string[] {
  const validos = anterior.filter((id) => disponibles.includes(id));
  if (validos.length === 0) {
    const elegidas = categoriasFrecuentes(movimientos, tipo, huecos);
    for (const id of disponibles) {
      if (elegidas.length >= huecos) break;
      if (!elegidas.includes(id)) elegidas.push(id);
    }
    return disponibles.filter((id) => elegidas.includes(id));
  }

  const usos = usosRecientes(movimientos, tipo);
  const uso = (id: string) => usos.get(id) ?? 0;
  const fuera = disponibles.filter((id) => !validos.includes(id)).sort((a, b) => uso(b) - uso(a));
  // Una categoría borrada deja su hueco a la más usada de las que están fuera.
  const celdas = anterior
    .slice(0, huecos)
    .map((id) => (disponibles.includes(id) ? id : fuera.shift()))
    .filter((id) => id !== undefined);
  while (celdas.length < huecos && fuera.length > 0) celdas.push(fuera.shift()!);

  while (fuera.length > 0) {
    const menosUsada = celdas.reduce((min, id) => (uso(id) < uso(min) ? id : min));
    if (uso(fuera[0]) - uso(menosUsada) < MARGEN_CAMBIO_HUECO) break;
    celdas[celdas.indexOf(menosUsada)] = fuera.shift()!;
    fuera.push(menosUsada);
    fuera.sort((a, b) => uso(b) - uso(a));
  }
  return celdas;
}

/** La categoría en la que más se repite un importe exacto, para ofrecerla si se escribe antes de elegir. Mismas reglas que `importesHabituales`. */
export function categoriaPorImporte(movimientos: Movimiento[], tipo: Tipo, centimos: number): string | null {
  const usos = new Map<string, number>();
  movimientos
    .filter(
      (m) =>
        m.tipo === tipo && m.importe_centimos === centimos && !m.recurrente_id && m.pagado_centimos === null,
    )
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, MOVIMIENTOS_RECIENTES)
    .forEach((m) => usos.set(m.categoria_id, (usos.get(m.categoria_id) ?? 0) + 1));
  const [primera] = [...usos].filter(([, n]) => n >= USOS_MINIMOS).sort((a, b) => b[1] - a[1]);
  return primera?.[0] ?? null;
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

const DIAS_HABITO = 14;
const DIAS_CON_APUNTES_MINIMO = 10;

/** Ayer no hay nada apuntado a mano y lo normal es apuntar casi a diario: seguramente se olvidó. Los recurrentes no cuentan. */
export function ayerSinApuntar(movimientos: Movimiento[], dia: string): boolean {
  const conApuntes = new Set(movimientos.filter((m) => !m.recurrente_id).map((m) => m.fecha));
  let fecha = diaAnterior(dia);
  if (conApuntes.has(fecha)) return false;
  let dias = 0;
  for (let i = 0; i < DIAS_HABITO; i++) {
    fecha = diaAnterior(fecha);
    if (conApuntes.has(fecha)) dias++;
  }
  return dias >= DIAS_CON_APUNTES_MINIMO;
}

/** Hacen falta al menos estos meses anteriores con gastos para hablar de "lo normal". */
const MESES_PARA_LO_NORMAL = 3;

function mediana(valores: number[]): number {
  const orden = [...valores].sort((a, b) => a - b);
  const mitad = Math.floor(orden.length / 2);
  return orden.length % 2 ? orden[mitad] : Math.round((orden[mitad - 1] + orden[mitad]) / 2);
}

/** Los meses anteriores a `mes` que se cargan con él y tienen algún gasto, del más reciente al más antiguo. */
function mesesAnterioresConGastos(movimientos: Movimiento[], mes: string): string[] {
  const conGastos = new Set(movimientos.filter((m) => m.tipo === 'gasto').map((m) => mesDe(m.fecha)));
  return Array.from({ length: MESES_EVOLUCION - 1 }, (_, i) => sumarMeses(mes, -1 - i)).filter((m) =>
    conGastos.has(m),
  );
}

/**
 * Lo que se espera gastar en el mes en curso: lo que llevas, más los recurrentes del mes pasado que aún no han
 * llegado, más tu gasto diario normal (la mediana de los meses anteriores, sin recurrentes) por los días que quedan.
 * Con la mediana, un gasto grande y suelto no dispara la cifra. Null si no hay meses anteriores suficientes.
 */
export function previsionMes(movimientos: Movimiento[], dia: string): number | null {
  const mes = mesDe(dia);
  const anteriores = mesesAnterioresConGastos(movimientos, mes);
  const mesPasado = sumarMeses(mes, -1);
  const variable = new Map(anteriores.map((m) => [m, 0]));
  const recurrentesPasado = new Map<string, number>();
  const recurrentesEste = new Set<string>();
  let llevas = 0;
  for (const m of movimientos) {
    if (m.tipo !== 'gasto') continue;
    const suyo = mesDe(m.fecha);
    if (suyo === mes) {
      llevas += m.importe_centimos;
      if (m.recurrente_id) recurrentesEste.add(m.recurrente_id);
    } else if (m.recurrente_id) {
      if (suyo === mesPasado)
        recurrentesPasado.set(
          m.recurrente_id,
          (recurrentesPasado.get(m.recurrente_id) ?? 0) + m.importe_centimos,
        );
    } else if (variable.has(suyo)) {
      variable.set(suyo, variable.get(suyo)! + m.importe_centimos);
    }
  }
  // shortcut: un recurrente pausado este mes se sigue esperando, mejorar si se pausan a menudo.
  const porLlegar = [...recurrentesPasado]
    .filter(([id]) => !recurrentesEste.has(id))
    .reduce((t, [, c]) => t + c, 0);
  // Un mes con solo recurrentes es un mes sin usar la app, no un mes sin gastar.
  const conApuntes = [...variable].filter(([, total]) => total > 0);
  if (conApuntes.length < MESES_PARA_LO_NORMAL) return null;
  const diario = mediana(conApuntes.map(([m, total]) => total / diasDelMes(m)));
  const quedan = diasDelMes(mes) - Number(dia.slice(8));
  return llevas + porLlegar + Math.round(diario * quedan);
}

export interface PorEncima {
  categoria: Categoria;
  /** Lo gastado este mes menos lo normal en un mes entero. */
  diferencia: number;
}

const MARGEN_POR_ENCIMA = 1.3;
const DIFERENCIA_MINIMA = 2000;
const POR_ENCIMA_A_LA_VISTA = 2;

/**
 * Categorías en las que el mes ya supera claramente lo que sueles gastar en un mes entero: la mediana de los meses
 * anteriores con gastos, contando los que no usaste esa categoría. Una categoría poco habitual no tiene "normal".
 */
export function porEncimaDeLoNormal(
  movimientos: Movimiento[],
  categorias: Categoria[],
  mes: string,
): PorEncima[] {
  const anteriores = mesesAnterioresConGastos(movimientos, mes);
  if (anteriores.length < MESES_PARA_LO_NORMAL) return [];
  const total = (categoriaId: string, periodo: string) =>
    movimientos
      .filter((m) => m.tipo === 'gasto' && m.categoria_id === categoriaId && mesDe(m.fecha) === periodo)
      .reduce((t, m) => t + m.importe_centimos, 0);
  return categorias
    .filter((c) => c.tipo === 'gasto')
    .map((categoria) => {
      const normal = mediana(anteriores.map((m) => total(categoria.id, m)));
      const actual = total(categoria.id, mes);
      const encima =
        normal > 0 && actual >= normal * MARGEN_POR_ENCIMA && actual - normal >= DIFERENCIA_MINIMA;
      return { categoria, diferencia: encima ? actual - normal : 0 };
    })
    .filter((p) => p.diferencia > 0)
    .sort((a, b) => b.diferencia - a.diferencia)
    .slice(0, POR_ENCIMA_A_LA_VISTA);
}

export interface TopeMes {
  categoria: Categoria;
  gastado: number;
  tope: number;
}

/** Las categorías con tope y lo gastado en ellas en el mes, de la más cerca de pasarse a la que menos. */
export function topesDelMes(movimientos: Movimiento[], categorias: Categoria[], mes: string): TopeMes[] {
  const gastado = new Map(
    gastosPorCategoria(movimientos, categorias, mes).map((g) => [g.categoria.id, g.total]),
  );
  return categorias
    .filter((c) => c.tipo === 'gasto' && c.tope_centimos)
    .map((categoria) => ({
      categoria,
      gastado: gastado.get(categoria.id) ?? 0,
      tope: categoria.tope_centimos!,
    }))
    .sort((a, b) => b.gastado / b.tope - a.gastado / a.tope);
}

export interface DiaCalendario {
  fecha: string;
  /** Sin recurrentes: el alquiler no es un gasto del día a día. */
  gastos: number;
  /** De 0 (nada) a 4 (el día que más), en raíz cuadrada para que un gasto grande no apague los demás. */
  nivel: number;
  futuro: boolean;
}

export interface Calendario {
  /** Huecos antes del día 1, con la semana empezando en lunes. */
  hueco: number;
  dias: DiaCalendario[];
  /** Días ya pasados (o de hoy) sin gastos del día a día. */
  sinGastar: number;
}

export function calendarioMes(movimientos: Movimiento[], mes: string, dia: string): Calendario {
  const porDia = new Map<string, number>();
  for (const m of movimientos) {
    if (m.tipo === 'gasto' && !m.recurrente_id && mesDe(m.fecha) === mes)
      porDia.set(m.fecha, (porDia.get(m.fecha) ?? 0) + m.importe_centimos);
  }
  const maximo = Math.max(0, ...porDia.values());
  const dias = Array.from({ length: diasDelMes(mes) }, (_, i) => {
    const fecha = `${mes}-${String(i + 1).padStart(2, '0')}`;
    const gastos = porDia.get(fecha) ?? 0;
    const nivel = gastos > 0 ? Math.min(4, Math.max(1, Math.ceil(Math.sqrt(gastos / maximo) * 4))) : 0;
    return { fecha, gastos, nivel, futuro: fecha > dia };
  });
  const primero = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1, 1).getDay();
  return {
    hueco: (primero + 6) % 7,
    dias,
    sinGastar: dias.filter((d) => !d.futuro && d.gastos === 0).length,
  };
}

export interface CierreMes {
  totales: TotalesMes;
  /** Las tres categorías de más gasto. */
  primeras: GastoCategoria[];
  /** El gasto suelto más grande, sin recurrentes. */
  mayor: Movimiento | null;
  sinGastar: number;
}

/** Lo que cuenta la página de cierre de un mes ya terminado. */
export function cierreMes(movimientos: Movimiento[], categorias: Categoria[], mes: string): CierreMes {
  const sueltos = movimientos.filter((m) => m.tipo === 'gasto' && !m.recurrente_id && mesDe(m.fecha) === mes);
  return {
    totales: totalesMes(movimientos, mes),
    primeras: gastosPorCategoria(movimientos, categorias, mes).slice(0, 3),
    mayor: sueltos.reduce<Movimiento | null>(
      (max, m) => (!max || m.importe_centimos > max.importe_centimos ? m : max),
      null,
    ),
    sinGastar: calendarioMes(movimientos, mes, `${mes}-31`).sinGastar,
  };
}

/** El cierre del mes pasado se ofrece durante la primera semana del mes. */
export const DIAS_CIERRE = 7;

export interface GastoViaje {
  total: number;
  dias: number;
  porCategoria: GastoCategoria[];
}

/** Lo gastado en un viaje: los gastos de sus fechas, sin recurrentes. Si sigue en curso, hasta hoy. */
export function gastoDeViaje(
  movimientos: Movimiento[],
  categorias: Categoria[],
  viaje: Viaje,
  hoy: string,
): GastoViaje {
  const hasta = viaje.hasta ?? hoy;
  const delViaje = movimientos.filter(
    (m) => m.tipo === 'gasto' && !m.recurrente_id && m.fecha >= viaje.desde && m.fecha <= hasta,
  );
  const porCategoria = gastosPorCategoria(delViaje, categorias, '');
  const dias = Math.round((diaADate(hasta).getTime() - diaADate(viaje.desde).getTime()) / 86_400_000) + 1;
  return { total: porCategoria.reduce((t, g) => t + g.total, 0), dias: Math.max(dias, 1), porCategoria };
}

function diaADate(fecha: string): Date {
  return new Date(Number(fecha.slice(0, 4)), Number(fecha.slice(5, 7)) - 1, Number(fecha.slice(8, 10)));
}
