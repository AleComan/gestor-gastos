import type { Categoria, Movimiento, NotaMes, Operacion, Posicion, Recurrente, Subcategoria } from './tipos';

/** Todo lo de una cuenta en un archivo, para guardarlo aparte y poder volver a subirlo. */
export interface Copia {
  app: 'libreta';
  version: 1;
  creada: string;
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  recurrentes: Recurrente[];
  movimientos: Movimiento[];
  notas: NotaMes[];
  posiciones: Posicion[];
  operaciones: Operacion[];
}

type Tabla =
  'categorias' | 'subcategorias' | 'recurrentes' | 'movimientos' | 'notas' | 'posiciones' | 'operaciones';

// Solo estas columnas entran al restaurar: nunca `user_id`, que lo pone la base de datos con la sesión.
const CAMPOS: Record<Tabla, string[]> = {
  categorias: ['id', 'nombre', 'tipo', 'icono', 'tipo_gasto_defecto', 'tope_centimos'],
  subcategorias: ['id', 'categoria_id', 'nombre'],
  recurrentes: [
    'id',
    'tipo',
    'categoria_id',
    'importe_centimos',
    'descripcion',
    'tipo_gasto',
    'subcategoria_id',
    'dia_del_mes',
    'proxima',
    'activa',
  ],
  movimientos: [
    'id',
    'tipo',
    'categoria_id',
    'importe_centimos',
    'pagado_centimos',
    'fecha',
    'descripcion',
    'tipo_gasto',
    'subcategoria_id',
    'recurrente_id',
  ],
  notas: ['mes', 'texto'],
  posiciones: ['id', 'nombre'],
  operaciones: ['id', 'posicion_id', 'tipo', 'fecha', 'importe_centimos', 'valor_centimos', 'creada_en'],
};

const NO_VALE = 'Ese archivo no es una copia de la Libreta.';

/** Lee una copia subida por el usuario: comprueba su forma y se queda solo con las columnas conocidas. */
export function leerCopia(texto: string): Copia {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Error(NO_VALE);
  }
  const copia = datos as Record<string, unknown>;
  if (copia?.app !== 'libreta' || copia.version !== 1) throw new Error(NO_VALE);
  const tabla = <T>(nombre: Tabla): T[] => {
    const filas = copia[nombre];
    if (!Array.isArray(filas)) throw new Error(NO_VALE);
    return filas.map((fila) => {
      if (typeof fila !== 'object' || fila === null) throw new Error(NO_VALE);
      if (nombre !== 'notas' && typeof (fila as { id?: unknown }).id !== 'string') throw new Error(NO_VALE);
      return Object.fromEntries(
        CAMPOS[nombre].map((c) => [c, (fila as Record<string, unknown>)[c] ?? null]),
      ) as T;
    });
  };
  return {
    app: 'libreta',
    version: 1,
    creada: typeof copia.creada === 'string' ? copia.creada : '',
    categorias: tabla('categorias'),
    subcategorias: tabla('subcategorias'),
    recurrentes: tabla('recurrentes'),
    movimientos: tabla('movimientos'),
    notas: tabla('notas'),
    // Faltan en las copias anteriores a Patrimonio.
    posiciones: copia.posiciones === undefined ? [] : tabla('posiciones'),
    operaciones: copia.operaciones === undefined ? [] : tabla('operaciones'),
  };
}
