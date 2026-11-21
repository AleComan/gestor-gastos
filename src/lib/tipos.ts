export type Tipo = 'gasto' | 'ingreso';

export type TipoGasto = 'fijo' | 'necesidad' | 'deseo';

export const TIPOS_GASTO: { valor: TipoGasto; etiqueta: string }[] = [
  { valor: 'fijo', etiqueta: 'Fijo' },
  { valor: 'necesidad', etiqueta: 'Necesidad' },
  { valor: 'deseo', etiqueta: 'Deseo' },
];

export interface Categoria {
  id: string;
  nombre: string;
  tipo: Tipo;
  icono: string;
  /** Solo en gastos: el tipo que se rellena al elegir la categoría al apuntar. */
  tipo_gasto_defecto: TipoGasto | null;
  /** Solo en gastos, y opcional: lo máximo que quieres gastar en ella cada mes. */
  tope_centimos: number | null;
}

/** Un viaje: lo gastado en él son los gastos de sus fechas, sin recurrentes. */
export interface Viaje {
  id: string;
  nombre: string;
  desde: string;
  /** Sin fecha de vuelta, sigue en curso. */
  hasta: string | null;
}

/** Una nota libre para un mes, como "mudanza". */
export interface NotaMes {
  /** Como "2026-11". */
  mes: string;
  texto: string;
}

export interface Subcategoria {
  id: string;
  categoria_id: string;
  nombre: string;
}

export interface Movimiento {
  id: string;
  tipo: Tipo;
  categoria_id: string;
  /** Lo que cuenta en las estadísticas: tu parte del gasto o el ingreso recibido. */
  importe_centimos: number;
  /** Solo si pagaste más de lo que te corresponde. */
  pagado_centimos: number | null;
  fecha: string;
  descripcion: string | null;
  /** Solo en gastos, y opcional. */
  tipo_gasto: TipoGasto | null;
  /** Siempre dentro de `categoria_id`; la base de datos lo garantiza. */
  subcategoria_id: string | null;
  /** Regla recurrente que lo creó, si la hay. */
  recurrente_id: string | null;
}

export type DatosMovimiento = Omit<Movimiento, 'id' | 'recurrente_id'>;

export interface Recurrente {
  id: string;
  tipo: Tipo;
  categoria_id: string;
  importe_centimos: number;
  descripcion: string | null;
  tipo_gasto: TipoGasto | null;
  subcategoria_id: string | null;
  dia_del_mes: number;
  /** Fecha de la próxima ocurrencia que aún no se ha creado. */
  proxima: string;
  activa: boolean;
}

export type DatosRecurrente = Omit<Recurrente, 'id' | 'activa'>;

/**
 * Tipo de gasto al cambiar de categoría: se pone el de la nueva solo si no habías elegido uno a mano,
 * es decir, si estaba vacío o era el de la categoría anterior.
 */
export function tipoGastoAlElegir(
  actual: TipoGasto | null,
  defectoAnterior: TipoGasto | null,
  defectoNuevo: TipoGasto | null,
): TipoGasto | null {
  return actual === null || actual === defectoAnterior ? defectoNuevo : actual;
}
