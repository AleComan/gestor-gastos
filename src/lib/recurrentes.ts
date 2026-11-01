import { mesDe, sumarMeses } from './fechas';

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
