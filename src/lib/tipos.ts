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

/** Una inversión: un fondo, unas acciones... */
export interface Posicion {
  id: string;
  nombre: string;
}

export type TipoOperacion = 'inicio' | 'ajuste' | 'alta' | 'aportar' | 'vender' | 'valor';

export interface Operacion {
  id: string;
  /** Null en el saldo inicial y en los ajustes, que son del ahorro. */
  posicion_id: string | null;
  tipo: TipoOperacion;
  fecha: string;
  /** inicio: ahorro de partida. ajuste: diferencia, con signo. alta: lo invertido. aportar: lo metido. vender: lo recibido. */
  importe_centimos: number;
  /** alta y valor: lo que vale. vender: lo que valía justo antes. */
  valor_centimos: number | null;
  creada_en: string;
}
