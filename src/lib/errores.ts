const SIN_CONEXION = 'Sin conexión. Inténtalo de nuevo cuando tengas internet.';

/** Traduce los errores de Supabase a un mensaje que se entienda. */
export function mensajeError(error: { code?: string; message: string }): string {
  if (error.code === '23503') return 'Esa categoría tiene movimientos o recurrentes y no se puede borrar.';
  if (error.code === '23505') return 'Ya existe una categoría con ese nombre.';
  // Cada navegador describe el fallo de red a su manera; "Load failed" es Safari.
  if (/failed to fetch|networkerror|load failed/i.test(error.message)) return SIN_CONEXION;
  return error.message;
}

const ERRORES_REGISTRO: Record<string, string> = {
  user_already_exists: 'Ya hay una cuenta con ese email: entra con tu contraseña.',
  email_exists: 'Ya hay una cuenta con ese email: entra con tu contraseña.',
  weak_password: 'La contraseña es demasiado débil: prueba con una más larga.',
  email_address_invalid: 'Ese email no es válido.',
  signup_disabled: 'Ahora mismo no se pueden crear cuentas.',
  over_request_rate_limit: 'Demasiados intentos seguidos. Espera un poco y vuelve a probar.',
};

/** Supabase no deja pasar el texto del trigger `solo_invitados`: solo dice que falló la base de datos. */
export function mensajeRegistro(error: { code?: string; message: string }): string {
  if (error.code && ERRORES_REGISTRO[error.code]) return ERRORES_REGISTRO[error.code];
  if (/database error saving new user/i.test(error.message)) {
    return 'Ese email no está invitado. Pide a quien te pasó la app que lo añada.';
  }
  return `No se pudo crear la cuenta. ${mensajeError(error)}`;
}

export function esSinConexion(error: Error): boolean {
  return error.message === SIN_CONEXION;
}
