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
  dia_del_mes: number;
  /** Fecha de la próxima ocurrencia que aún no se ha creado. */
  proxima: string;
  activa: boolean;
}

export type DatosRecurrente = Omit<Recurrente, 'id' | 'activa'>;
