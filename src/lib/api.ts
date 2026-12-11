import { createClient } from '@supabase/supabase-js';
import type { Copia } from './copia';
import { mensajeError } from './errores';
import { hoy } from './fechas';
import { movimientosDeRegla, ocurrenciasPendientes } from './recurrentes';
import type {
  Categoria,
  DatosMovimiento,
  DatosRecurrente,
  Movimiento,
  NotaMes,
  Operacion,
  Posicion,
  Recurrente,
  Subcategoria,
  Tipo,
  TipoGasto,
} from './tipos';

const url = import.meta.env.VITE_SUPABASE_URL;
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !clave) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY (mira .env.example)');
}

export const supabase = createClient(url, clave);

const TAM_PAGINA = 1000;
const COLUMNAS_MOV =
  'id,tipo,categoria_id,importe_centimos,pagado_centimos,fecha,descripcion,tipo_gasto,subcategoria_id,recurrente_id';
const COLUMNAS_REC =
  'id,tipo,categoria_id,importe_centimos,descripcion,tipo_gasto,subcategoria_id,dia_del_mes,proxima,activa';

function comprobar(error: { code?: string; message: string } | null): void {
  if (error) throw new Error(mensajeError(error));
}

const MAX_ERRORES_POR_SESION = 5;
let erroresEnviados = 0;

/** Guarda un fallo para leerlo en el panel. Nunca falla: si no se puede guardar, se pierde sin más. */
export function registrarError(mensaje: string, pila?: string): void {
  if (erroresEnviados >= MAX_ERRORES_POR_SESION || !navigator.onLine) return;
  erroresEnviados++;
  supabase
    .from('errores_cliente')
    .insert({
      mensaje: (mensaje || 'Sin mensaje').slice(0, 1000),
      pila: pila?.slice(0, 4000) ?? null,
      version: import.meta.env.VITE_VERSION,
      navegador: navigator.userAgent.slice(0, 300),
    })
    .then(
      () => {},
      () => {},
    );
}

export async function cargarCategorias(): Promise<Categoria[]> {
  const { data, error } = await supabase
    .from('categorias')
    .select('id,nombre,tipo,icono,tipo_gasto_defecto,tope_centimos');
  comprobar(error);
  return data as Categoria[];
}

export async function cargarSubcategorias(): Promise<Subcategoria[]> {
  const { data, error } = await supabase.from('subcategorias').select('id,categoria_id,nombre');
  comprobar(error);
  return data as Subcategoria[];
}

export async function crearSubcategoria(categoriaId: string, nombre: string): Promise<void> {
  const { error } = await supabase.from('subcategorias').insert({ categoria_id: categoriaId, nombre });
  comprobar(error);
}

export async function borrarSubcategoria(id: string): Promise<void> {
  const { error } = await supabase.from('subcategorias').delete().eq('id', id);
  comprobar(error);
}

/** Sin límites devuelve todo. `hasta` es exclusivo. Pagina porque la API corta en 1000 filas. */
export async function cargarMovimientos(desde?: string, hasta?: string): Promise<Movimiento[]> {
  const todos: Movimiento[] = [];
  for (let inicio = 0; ; inicio += TAM_PAGINA) {
    let consulta = supabase.from('movimientos').select(COLUMNAS_MOV);
    if (desde) consulta = consulta.gte('fecha', desde);
    if (hasta) consulta = consulta.lt('fecha', hasta);
    const { data, error } = await consulta
      .order('fecha', { ascending: false })
      .order('creado_en', { ascending: false })
      .order('id')
      .range(inicio, inicio + TAM_PAGINA - 1);
    comprobar(error);
    todos.push(...(data as Movimiento[]));
    if (data!.length < TAM_PAGINA) return todos;
  }
}

/** Repetirlo es seguro: si la subida anterior llegó pero se perdió la respuesta, no se duplica. */
/** Sobrescribe si ya estaba: lo de la cola es lo último, y puede corregirse mientras se sube. */
export async function subirMovimiento(movimiento: Movimiento): Promise<void> {
  const { error } = await supabase.from('movimientos').upsert(movimiento, { onConflict: 'id' });
  comprobar(error);
}

export async function actualizarMovimiento(datos: DatosMovimiento, id: string): Promise<void> {
  const { error } = await supabase.from('movimientos').update(datos).eq('id', id);
  comprobar(error);
}

export async function borrarMovimiento(id: string): Promise<void> {
  const { error } = await supabase.from('movimientos').delete().eq('id', id);
  comprobar(error);
}

export async function cargarRecurrentes(): Promise<Recurrente[]> {
  const { data, error } = await supabase
    .from('recurrentes')
    .select(COLUMNAS_REC)
    .order('creada_en', { ascending: false });
  comprobar(error);
  return data as Recurrente[];
}

export async function crearRecurrente(datos: DatosRecurrente): Promise<void> {
  const { error } = await supabase.from('recurrentes').insert(datos);
  comprobar(error);
}

export async function actualizarRecurrente(id: string, datos: DatosRecurrente): Promise<void> {
  const { error } = await supabase.from('recurrentes').update(datos).eq('id', id);
  comprobar(error);
}

export async function pausarRecurrente(id: string, activa: boolean): Promise<void> {
  const { error } = await supabase.from('recurrentes').update({ activa }).eq('id', id);
  comprobar(error);
}

export async function borrarRecurrente(id: string): Promise<void> {
  const { error } = await supabase.from('recurrentes').delete().eq('id', id);
  comprobar(error);
}

/**
 * Crea los movimientos de las reglas activas que ya han vencido. Devuelve cuántos ha creado.
 * Es seguro repetirlo o hacerlo desde dos dispositivos: la base de datos ignora los duplicados.
 */
export async function generarRecurrentes(): Promise<number> {
  const { data, error } = await supabase
    .from('recurrentes')
    .select(COLUMNAS_REC)
    .eq('activa', true)
    .lte('proxima', hoy());
  comprobar(error);

  let creados = 0;
  for (const regla of data as Recurrente[]) {
    const { fechas, siguiente } = ocurrenciasPendientes(regla.proxima, regla.dia_del_mes, hoy());
    if (fechas.length === 0) continue;
    const { error: errorMov } = await supabase.from('movimientos').upsert(movimientosDeRegla(regla, fechas), {
      onConflict: 'recurrente_id,fecha',
      ignoreDuplicates: true,
    });
    comprobar(errorMov);
    const { error: errorRegla } = await supabase
      .from('recurrentes')
      .update({ proxima: siguiente })
      .eq('id', regla.id);
    comprobar(errorRegla);
    creados += fechas.length;
  }
  return creados;
}

export async function crearCategoria(
  nombre: string,
  tipo: Tipo,
  icono: string,
  tipoGastoDefecto: TipoGasto | null,
  tope: number | null,
): Promise<void> {
  const { error } = await supabase
    .from('categorias')
    .insert({ nombre, tipo, icono, tipo_gasto_defecto: tipoGastoDefecto, tope_centimos: tope });
  comprobar(error);
}

export async function actualizarCategoria(
  id: string,
  nombre: string,
  icono: string,
  tipoGastoDefecto: TipoGasto | null,
  tope: number | null,
): Promise<void> {
  const { error } = await supabase
    .from('categorias')
    .update({ nombre, icono, tipo_gasto_defecto: tipoGastoDefecto, tope_centimos: tope })
    .eq('id', id);
  comprobar(error);
}

export async function borrarCategoria(id: string): Promise<void> {
  const { error } = await supabase.from('categorias').delete().eq('id', id);
  comprobar(error);
}

export async function cargarNotas(): Promise<NotaMes[]> {
  const { data, error } = await supabase.from('notas_mes').select('mes,texto');
  comprobar(error);
  return data as NotaMes[];
}

/** Una nota por mes: guardarla otra vez la sustituye. */
export async function guardarNota(mes: string, texto: string): Promise<void> {
  const { error } = await supabase.from('notas_mes').upsert({ mes, texto }, { onConflict: 'user_id,mes' });
  comprobar(error);
}

export async function borrarNota(mes: string): Promise<void> {
  const { error } = await supabase.from('notas_mes').delete().eq('mes', mes);
  comprobar(error);
}

export async function cargarPosiciones(): Promise<Posicion[]> {
  const { data, error } = await supabase.from('posiciones').select('id,nombre').order('nombre');
  comprobar(error);
  return data as Posicion[];
}

/** Pagina como los movimientos: con una fila de menos, el patrimonio saldría mal sin avisar. */
export async function cargarOperaciones(): Promise<Operacion[]> {
  const todas: Operacion[] = [];
  for (let inicio = 0; ; inicio += TAM_PAGINA) {
    const { data, error } = await supabase
      .from('operaciones_patrimonio')
      .select('id,posicion_id,tipo,fecha,importe_centimos,valor_centimos,creada_en')
      .order('id')
      .range(inicio, inicio + TAM_PAGINA - 1);
    comprobar(error);
    todas.push(...(data as Operacion[]));
    if (data!.length < TAM_PAGINA) return todas;
  }
}

/** Con el id creado en el cliente, reintentar no duplica. */
export async function guardarPosicion(posicion: Posicion): Promise<void> {
  const { error } = await supabase.from('posiciones').upsert(posicion, { onConflict: 'id' });
  comprobar(error);
}

export async function borrarPosicion(id: string): Promise<void> {
  const { error } = await supabase.from('posiciones').delete().eq('id', id);
  comprobar(error);
}

export async function guardarOperacion(operacion: Omit<Operacion, 'creada_en'>): Promise<void> {
  const { error } = await supabase.from('operaciones_patrimonio').upsert(operacion, { onConflict: 'id' });
  comprobar(error);
}

export async function borrarOperacion(id: string): Promise<void> {
  const { error } = await supabase.from('operaciones_patrimonio').delete().eq('id', id);
  comprobar(error);
}

const FILAS_POR_SUBIDA = 500;

/**
 * Sube una copia con `upsert` por id: lo que ya existe se actualiza y lo que falta se crea, así que repetirla no
 * duplica nada. Lo que tengas y no esté en la copia se queda. Va en orden, para que cada fila encuentre aquello
 * a lo que apunta. Si una copia es de otra cuenta, sus ids chocan con filas que RLS no deja tocar y falla.
 */
export async function restaurarCopia(copia: Copia): Promise<void> {
  const pasos: [string, object[], string][] = [
    ['categorias', copia.categorias, 'id'],
    ['subcategorias', copia.subcategorias, 'id'],
    ['recurrentes', copia.recurrentes, 'id'],
    ['movimientos', copia.movimientos, 'id'],
    ['notas_mes', copia.notas, 'user_id,mes'],
    ['posiciones', copia.posiciones, 'id'],
    ['operaciones_patrimonio', copia.operaciones, 'id'],
  ];
  // Solo puede haber un saldo inicial: el de la copia sustituye al actual.
  if (copia.operaciones.some((o) => o.tipo === 'inicio')) {
    const { error } = await supabase.from('operaciones_patrimonio').delete().eq('tipo', 'inicio');
    comprobar(error);
  }
  for (const [tabla, filas, conflicto] of pasos) {
    for (let i = 0; i < filas.length; i += FILAS_POR_SUBIDA) {
      const { error } = await supabase
        .from(tabla)
        .upsert(filas.slice(i, i + FILAS_POR_SUBIDA), { onConflict: conflicto });
      comprobar(error);
    }
  }
}
