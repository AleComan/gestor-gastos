import { type SyntheticEvent, useState } from 'react';
import { supabase } from '../lib/api';

export function Login() {
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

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
        <img src="/icon.svg" alt="" width="64" height="64" />
        <h1>Gestor de gastos</h1>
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
