import { createClient } from '@supabase/supabase-js';
import type { Categoria, DatosMovimiento, Movimiento, Tipo } from './tipos';

const url = import.meta.env.VITE_SUPABASE_URL;
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !clave) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY (mira .env.example)');
}

export const supabase = createClient(url, clave);

const TAM_PAGINA = 1000;
const COLUMNAS_MOV = 'id,tipo,categoria_id,importe_centimos,pagado_centimos,fecha,descripcion';

function comprobar(error: { code?: string; message: string } | null): void {
  if (!error) return;
  if (error.code === '23503') throw new Error('Esa categoría tiene movimientos y no se puede borrar.');
  if (error.code === '23505') throw new Error('Ya existe una categoría con ese nombre.');
  throw new Error(error.message);
}

export async function cargarCategorias(): Promise<Categoria[]> {
  const { data, error } = await supabase.from('categorias').select('id,nombre,tipo,icono');
  comprobar(error);
  return data as Categoria[];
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

export async function guardarMovimiento(datos: DatosMovimiento, id?: string): Promise<void> {
  const { error } = id
    ? await supabase.from('movimientos').update(datos).eq('id', id)
    : await supabase.from('movimientos').insert(datos);
  comprobar(error);
}

export async function borrarMovimiento(id: string): Promise<void> {
  const { error } = await supabase.from('movimientos').delete().eq('id', id);
  comprobar(error);
}

export async function crearCategoria(nombre: string, tipo: Tipo, icono: string): Promise<void> {
  const { error } = await supabase.from('categorias').insert({ nombre, tipo, icono });
  comprobar(error);
}

export async function borrarCategoria(id: string): Promise<void> {
  const { error } = await supabase.from('categorias').delete().eq('id', id);
  comprobar(error);
}
