import { diasDelMes, mesDe, sumarMeses } from './fechas';
import type { DatosRecurrente, Movimiento, Recurrente } from './tipos';

/** Tope por pasada, para no crear cientos de filas de golpe si la fecha de inicio es muy antigua. */
const MAX_OCURRENCIAS = 120;

/** Día `dia` de `mes`; si el mes es más corto, su último día. */
export function fechaEnMes(mes: string, dia: number): string {
  return `${mes}-${String(Math.min(dia, diasDelMes(mes))).padStart(2, '0')}`;
}

/**
 * Día del mes de una regla tras editarla. Solo cambia si se ha tocado la fecha:
 * una regla del día 31 puede tener guardado un 28 como próxima fecha y debe seguir siendo del 31.
 */
export function diaTrasEditar(regla: { proxima: string; dia_del_mes: number }, fecha: string): number {
  return fecha === regla.proxima ? regla.dia_del_mes : Number(fecha.slice(8, 10));
}

/**
 * Fechas vencidas de una regla, desde `proxima` hasta `hasta` (ambas incluidas),
 * y la fecha de la siguiente ocurrencia que queda por crear.
 */
export function ocurrenciasPendientes(
  proxima: string,
  dia: number,
  hasta: string,
): { fechas: string[]; siguiente: string } {
  const fechas: string[] = [];
  let fecha = proxima;
  let mes = mesDe(proxima);
  while (fecha <= hasta && fechas.length < MAX_OCURRENCIAS) {
    fechas.push(fecha);
    mes = sumarMeses(mes, 1);
    fecha = fechaEnMes(mes, dia);
  }
  return { fechas, siguiente: fecha };
}

/** Los movimientos que crea una regla en esas fechas: copian todo lo suyo, subcategoría incluida. */
export function movimientosDeRegla(regla: Recurrente, fechas: string[]) {
  return fechas.map((fecha) => ({
    tipo: regla.tipo,
    categoria_id: regla.categoria_id,
    subcategoria_id: regla.subcategoria_id,
    importe_centimos: regla.importe_centimos,
    pagado_centimos: null,
    fecha,
    descripcion: regla.descripcion,
    tipo_gasto: regla.tipo_gasto,
    recurrente_id: regla.id,
  }));
}

/** Meses seguidos, ya terminados, en los que tiene que repetirse un movimiento para proponerlo como recurrente. */
const MESES_SEGUIDOS = 3;
/** Cuántos días puede moverse de un mes a otro y seguir pareciendo el mismo pago. */
const MARGEN_DIAS = 6;

/**
 * Movimientos apuntados a mano que parecen recurrentes: misma categoría e importe, una sola vez en cada uno de los
 * tres últimos meses terminados y más o menos el mismo día. No propone lo que ya tiene una regla igual.
 * La primera fecha nunca es pasada ni cae en un mes que ya lo tiene apuntado, para no duplicarlo.
 */
export function sugerirRecurrentes(
  movimientos: Movimiento[],
  reglas: Recurrente[],
  hoy: string,
): DatosRecurrente[] {
  const mesActual = mesDe(hoy);
  const meses = Array.from({ length: MESES_SEGUIDOS }, (_, i) => sumarMeses(mesActual, -1 - i));
  const grupos = new Map<string, Movimiento[]>();
  for (const m of movimientos) {
    if (m.recurrente_id || ![...meses, mesActual].includes(mesDe(m.fecha))) continue;
    const clave = `${m.tipo}|${m.categoria_id}|${m.importe_centimos}`;
    grupos.set(clave, [...(grupos.get(clave) ?? []), m]);
  }
  const sugerencias: DatosRecurrente[] = [];
  for (const grupo of grupos.values()) {
    const porMes = meses.map((mes) => grupo.filter((m) => mesDe(m.fecha) === mes));
    if (porMes.some((lista) => lista.length !== 1)) continue;
    const dias = porMes.map(([m]) => Number(m.fecha.slice(8)));
    if (Math.max(...dias) - Math.min(...dias) > MARGEN_DIAS) continue;
    const ultimo = porMes[0][0];
    if (
      reglas.some(
        (r) =>
          r.tipo === ultimo.tipo &&
          r.categoria_id === ultimo.categoria_id &&
          r.importe_centimos === ultimo.importe_centimos,
      )
    )
      continue;
    const dia = dias[0];
    const esteMes = fechaEnMes(mesActual, dia);
    // Ya apuntado este mes: algo de la misma categoría cerca de ese día, aunque el importe haya cambiado
    // (el alquiler sube de 600 a 610 €). Si no, la regla crearía un segundo pago este mes.
    const yaEsteMes = movimientos.some(
      (m) =>
        !m.recurrente_id &&
        m.tipo === ultimo.tipo &&
        m.categoria_id === ultimo.categoria_id &&
        mesDe(m.fecha) === mesActual &&
        Math.abs(Number(m.fecha.slice(8)) - dia) <= MARGEN_DIAS,
    );
    sugerencias.push({
      tipo: ultimo.tipo,
      categoria_id: ultimo.categoria_id,
      importe_centimos: ultimo.importe_centimos,
      descripcion: ultimo.descripcion,
      tipo_gasto: ultimo.tipo_gasto,
      subcategoria_id: ultimo.subcategoria_id,
      dia_del_mes: dia,
      proxima: yaEsteMes || esteMes < hoy ? fechaEnMes(sumarMeses(mesActual, 1), dia) : esteMes,
    });
  }
  return sugerencias.sort((a, b) => b.importe_centimos - a.importe_centimos);
}
