import { mesDe, sumarMeses } from './fechas';
import type { Recurrente } from './tipos';

/** Tope por pasada, para no crear cientos de filas de golpe si la fecha de inicio es muy antigua. */
const MAX_OCURRENCIAS = 120;

function diasDelMes(mes: string): number {
  const [a, m] = mes.split('-').map(Number);
  return new Date(a, m, 0).getDate();
}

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
