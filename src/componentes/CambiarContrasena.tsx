import { type SyntheticEvent, useState } from 'react';
import { supabase } from '../lib/api';
import { mensajeError } from '../lib/errores';
import { Hoja } from './Hoja';

interface Props {
  email: string;
  onCerrar: () => void;
  onCambiada: () => void;
}

const MENSAJES: Record<string, string> = {
  weak_password: 'Es demasiado débil: prueba con una más larga.',
  same_password: 'Es la misma que ya tenías.',
  reauthentication_needed: 'Por seguridad, cierra sesión, vuelve a entrar y cámbiala enseguida.',
};

export function CambiarContrasena({ email, onCerrar, onCambiada }: Props) {
  const [nueva, setNueva] = useState('');
  const [repetida, setRepetida] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Al cambiarla o cancelar la hoja baja primero; `onCerrar` llega cuando ha terminado.
  const [visible, setVisible] = useState(true);

  async function guardar(e: SyntheticEvent) {
    e.preventDefault();
    if (nueva !== repetida) return setError('Las dos contraseñas no coinciden.');
    setEnviando(true);
    setError(null);
    try {
      const { error } = await supabase.auth.updateUser({ password: nueva });
      if (error) throw error;
      onCambiada();
      setVisible(false);
    } catch (err) {
      const fallo = err as Error & { code?: string };
      setError(MENSAJES[fallo.code ?? ''] ?? `No se pudo cambiar. ${mensajeError(fallo)}`);
      setEnviando(false);
    }
  }

  return (
    <Hoja titulo="Cambiar contraseña" abierta={visible} onCerrar={onCerrar}>
      <form className="formulario" onSubmit={guardar}>
        {/* Para que el gestor de contraseñas sepa de qué cuenta es. */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <label className="campo">
          Contraseña nueva
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
          />
        </label>
        <label className="campo">
          Repítela
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={repetida}
            onChange={(e) => setRepetida(e.target.value)}
          />
        </label>
        <p className="ayuda">Al menos 8 caracteres.</p>
        {error && (
          <p className="aviso aviso-error" role="alert">
            {error}
          </p>
        )}
        <div className="fila-botones">
          <button type="button" className="boton" onClick={() => setVisible(false)}>
            Cancelar
          </button>
          <button className="boton boton-principal" disabled={enviando}>
            {enviando ? 'Cambiando…' : 'Cambiar'}
          </button>
        </div>
      </form>
    </Hoja>
  );
}
