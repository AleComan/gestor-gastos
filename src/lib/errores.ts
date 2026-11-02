const SIN_CONEXION = 'Sin conexión. Inténtalo de nuevo cuando tengas internet.';

/** Traduce los errores de Supabase a un mensaje que se entienda. */
export function mensajeError(error: { code?: string; message: string }): string {
  if (error.code === '23503') return 'Esa categoría tiene movimientos o recurrentes y no se puede borrar.';
  if (error.code === '23505') return 'Ya existe una categoría con ese nombre.';
  // Cada navegador describe el fallo de red a su manera; "Load failed" es Safari.
  if (/failed to fetch|networkerror|load failed/i.test(error.message)) return SIN_CONEXION;
  return error.message;
}

export function esSinConexion(error: Error): boolean {
  return error.message === SIN_CONEXION;
}
