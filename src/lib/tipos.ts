export type Tipo = 'gasto' | 'ingreso';

export interface Categoria {
  id: string;
  nombre: string;
  tipo: Tipo;
  icono: string;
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
}

export type DatosMovimiento = Omit<Movimiento, 'id'>;
