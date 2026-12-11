import { diasDelMes, mesDe, sumarMeses } from './fechas';
import type { Movimiento, Operacion } from './tipos';

export interface EstadoPosicion {
  /** Lo invertido que sigue dentro. */
  coste: number;
  valor: number;
  /** Ganancia (o pérdida) de lo ya vendido. */
  realizado: number;
}

export interface Patrimonio {
  ahorro: number;
  invertido: number;
  total: number;
  posiciones: Map<string, EstadoPosicion>;
}

/** De la más antigua a la más nueva; el mismo día, en el orden en que se apuntaron. */
export function ordenarOperaciones(operaciones: Operacion[]): Operacion[] {
  return [...operaciones].sort(
    (a, b) => a.fecha.localeCompare(b.fecha) || Date.parse(a.creada_en) - Date.parse(b.creada_en),
  );
}

function aplicar(p: EstadoPosicion, o: Operacion): EstadoPosicion {
  const valor = o.valor_centimos ?? 0;
  switch (o.tipo) {
    case 'alta':
      return { ...p, coste: p.coste + o.importe_centimos, valor: p.valor + valor };
    case 'aportar':
      return { ...p, coste: p.coste + o.importe_centimos, valor: p.valor + o.importe_centimos };
    case 'valor':
      return { ...p, valor };
    case 'vender': {
      // El coste de lo vendido es proporcional a la parte de la posición que se vende.
      const coste = Math.round((p.coste * o.importe_centimos) / valor);
      return {
        coste: p.coste - coste,
        valor: valor - o.importe_centimos,
        realizado: p.realizado + o.importe_centimos - coste,
      };
    }
    default:
      return p;
  }
}

/** Cómo estaba una inversión al acabar el día `hasta`, con solo sus operaciones. */
export function estadoPosicion(operaciones: Operacion[], hasta: string): EstadoPosicion {
  return ordenarOperaciones(operaciones)
    .filter((o) => o.fecha <= hasta)
    .reduce(aplicar, { coste: 0, valor: 0, realizado: 0 });
}

/**
 * Día del último valor apuntado de una inversión: al comprarla, al venderla o al actualizarlo. Aportar después no
 * cuenta, porque suma al valor que ya había sin renovarlo.
 */
export function fechaValor(operaciones: Operacion[]): string | null {
  const [primera, ...resto] = ordenarOperaciones(operaciones);
  return resto.reverse().find((o) => o.tipo !== 'aportar')?.fecha ?? primera?.fecha ?? null;
}

/**
 * Lo que se tenía al acabar el día `hasta`, o null si aún no había saldo inicial. El ahorro es el inicial más lo que
 * ha entrado menos lo que ha salido desde su fecha: invertir lo mueve a una posición y vender lo devuelve.
 */
export function patrimonio(
  operaciones: Operacion[],
  movimientos: Movimiento[],
  hasta: string,
): Patrimonio | null {
  const inicio = operaciones.find((o) => o.tipo === 'inicio');
  if (!inicio || inicio.fecha > hasta) return null;
  // Lo anterior al saldo inicial ya está contado dentro de él.
  const cuenta = (fecha: string) => fecha >= inicio.fecha && fecha <= hasta;

  let ahorro = inicio.importe_centimos;
  for (const m of movimientos) {
    if (cuenta(m.fecha)) ahorro += m.tipo === 'ingreso' ? m.importe_centimos : -m.importe_centimos;
  }

  const posiciones = new Map<string, EstadoPosicion>();
  for (const o of ordenarOperaciones(operaciones)) {
    if (o.fecha > hasta) continue;
    if (cuenta(o.fecha)) {
      if (o.tipo === 'ajuste' || o.tipo === 'vender') ahorro += o.importe_centimos;
      if (o.tipo === 'aportar') ahorro -= o.importe_centimos;
    }
    if (!o.posicion_id) continue;
    const antes = posiciones.get(o.posicion_id) ?? { coste: 0, valor: 0, realizado: 0 };
    posiciones.set(o.posicion_id, aplicar(antes, o));
  }

  const invertido = [...posiciones.values()].reduce((suma, p) => suma + p.valor, 0);
  return { ahorro, invertido, total: ahorro + invertido, posiciones };
}

/** El patrimonio al acabar cada mes (el actual, a día de hoy), desde el saldo inicial y como mucho `meses`. */
export function evolucionPatrimonio(
  operaciones: Operacion[],
  movimientos: Movimiento[],
  hoy: string,
  meses = 12,
): (Patrimonio & { mes: string })[] {
  const puntos = [];
  for (let i = meses - 1; i >= 0; i--) {
    const mes = sumarMeses(mesDe(hoy), -i);
    const fin = `${mes}-${diasDelMes(mes)}`;
    const estado = patrimonio(operaciones, movimientos, fin < hoy ? fin : hoy);
    if (estado) puntos.push({ mes, ...estado });
  }
  return puntos;
}
