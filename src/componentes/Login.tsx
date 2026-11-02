import { type SyntheticEvent, useEffect, useState } from 'react';
import { supabase } from '../lib/api';

export function Login() {
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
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

  async function entrar(e: SyntheticEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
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
            autoComplete="current-password"
            required
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
          />
        </label>
        {error && (
          <p className="aviso aviso-error" role="alert">
            {error}
          </p>
        )}
        <button className="boton boton-principal" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}
