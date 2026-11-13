import { type SyntheticEvent, useEffect, useState } from 'react';
import { supabase } from '../lib/api';
import { mensajeRegistro } from '../lib/errores';

export function Login() {
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [repetida, setRepetida] = useState('');
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // La barra del sistema sigue a la tapa mientras se ve el login, y vuelve al papel al entrar.
  useEffect(() => {
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const antes = metas.map((m) => m.content);
    const tapa = getComputedStyle(document.documentElement).getPropertyValue('--tapa').trim();
    metas.forEach((m) => (m.content = tapa));
    return () => metas.forEach((m, i) => (m.content = antes[i]));
  }, []);

  async function crearCuenta() {
    if (contrasena !== repetida) return setError('Las dos contraseñas no coinciden.');
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: contrasena });
    if (error) setError(mensajeRegistro(error));
    // Solo pasa si en Supabase sigue activo "Confirm email", y ese email no llega: la confirma quien administra la app.
    else if (!data.session) setError('Cuenta creada, pero falta confirmarla. Avisa a quien te pasó la app.');
  }

  async function entrar(e: SyntheticEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      if (creando) return await crearCuenta();
      const { error } = await supabase.auth.signInWithPassword({ email, password: contrasena });
      if (error) {
        setError(
          error.message === 'Invalid login credentials'
            ? 'Email o contraseña incorrectos.'
            : `No se pudo entrar: ${error.message}`,
        );
      }
    } catch {
      setError('No se pudo conectar. Revisa tu conexión.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="pagina pagina-login">
      <header className="login-cabecera">
        <svg viewBox="26 20 48 60" width="44" height="55" aria-hidden="true">
          <rect x="26" y="20" width="48" height="60" rx="3" fill="var(--sobre-tapa)" />
          <rect x="34" y="34" width="32" height="4" rx="2" fill="var(--tapa)" />
          <rect x="34" y="46" width="32" height="4" rx="2" fill="var(--tapa)" />
          <rect x="34" y="58" width="20" height="4" rx="2" fill="var(--peligro)" />
        </svg>
        <h1>Libreta</h1>
      </header>
      <form className="formulario" onSubmit={entrar}>
        <label className="campo">
          Email
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="campo">
          Contraseña
          <input
            type="password"
            autoComplete={creando ? 'new-password' : 'current-password'}
            required
            minLength={creando ? 8 : undefined}
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
          />
        </label>
        {creando && (
          <>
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
            <p className="ayuda">Al menos 8 caracteres. Solo con un email invitado.</p>
          </>
        )}
        {error && (
          <p className="aviso aviso-error" role="alert">
            {error}
          </p>
        )}
        <button className="boton boton-principal" disabled={enviando}>
          {creando ? (enviando ? 'Creando…' : 'Crear cuenta') : enviando ? 'Entrando…' : 'Entrar'}
        </button>
        <button
          type="button"
          className="enlace"
          onClick={() => {
            setCreando(!creando);
            setRepetida('');
            setError(null);
          }}
        >
          {creando ? '¿Ya tienes cuenta? Entra' : '¿No tienes cuenta? Créala'}
        </button>
      </form>
    </main>
  );
}
