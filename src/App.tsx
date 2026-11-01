import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { Ajustes } from './componentes/Ajustes';
import { FormularioMovimiento } from './componentes/FormularioMovimiento';
import { Historial } from './componentes/Historial';
import { Login } from './componentes/Login';
import { Resumen } from './componentes/Resumen';
import { SelectorMes } from './componentes/SelectorMes';
import { cargarCategorias, cargarMovimientos, generarRecurrentes, supabase } from './lib/api';
import { hoy, mesDe, sumarMeses } from './lib/fechas';
import { MESES_EVOLUCION, ordenarCategorias } from './lib/resumen';
import type { Categoria, Movimiento } from './lib/tipos';

type Pestana = 'apuntar' | 'historial' | 'resumen' | 'ajustes';

const PESTANAS: { id: Pestana; texto: string; icono: string }[] = [
  { id: 'apuntar', texto: 'Apuntar', icono: '＋' },
  { id: 'historial', texto: 'Historial', icono: '☰' },
  { id: 'resumen', texto: 'Resumen', icono: '◔' },
  { id: 'ajustes', texto: 'Ajustes', icono: '⚙' },
];

export default function App() {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSesion(data.session);
      setListo(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => setSesion(nueva));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!listo) return null;
  return sesion ? <Principal email={sesion.user.email ?? ''} /> : <Login />;
}

function Principal({ email }: { email: string }) {
  const [pestana, setPestana] = useState<Pestana>('apuntar');
  const [mes, setMes] = useState(() => mesDe(hoy()));
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState<Movimiento | null>(null);
  const [version, setVersion] = useState(0);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  // Al abrir la app se crean los recurrentes que ya han vencido.
  useEffect(() => {
    generarRecurrentes()
      .then((creados) => {
        if (creados > 0) recargar();
      })
      .catch((e: Error) => setError(`No se pudieron generar los recurrentes: ${e.message}`));
  }, [recargar]);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    Promise.all([
      cargarCategorias(),
      cargarMovimientos(`${sumarMeses(mes, 1 - MESES_EVOLUCION)}-01`, `${sumarMeses(mes, 1)}-01`),
    ])
      .then(([cats, movs]) => {
        if (!vigente) return;
        setCategorias(ordenarCategorias(cats));
        setMovimientos(movs);
        setError(null);
      })
      .catch((e: Error) => {
        if (vigente) setError(`No se pudieron cargar los datos: ${e.message}`);
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [mes, version]);

  function cerrarEdicion() {
    setEditando(null);
    recargar();
  }

  return (
    <>
      <main className="pagina">
        {error && (
          <p className="aviso aviso-error" role="alert">
            {error}{' '}
            <button className="enlace" onClick={recargar}>
              Reintentar
            </button>
          </p>
        )}

        {editando ? (
          <FormularioMovimiento
            key={editando.id}
            categorias={categorias}
            inicial={editando}
            onGuardado={cerrarEdicion}
            onCancelar={() => setEditando(null)}
          />
        ) : (
          <>
            {pestana === 'apuntar' && <FormularioMovimiento categorias={categorias} onGuardado={recargar} />}
            {(pestana === 'historial' || pestana === 'resumen') && (
              <SelectorMes mes={mes} onCambio={setMes} />
            )}
            <div className={cargando ? 'recargando' : undefined}>
              {pestana === 'historial' && (
                <Historial
                  movimientos={movimientos}
                  categorias={categorias}
                  mes={mes}
                  cargando={cargando}
                  onEditar={setEditando}
                />
              )}
              {pestana === 'resumen' && (
                <Resumen movimientos={movimientos} categorias={categorias} mes={mes} cargando={cargando} />
              )}
            </div>
            {pestana === 'ajustes' && <Ajustes email={email} categorias={categorias} onCambio={recargar} />}
          </>
        )}
      </main>

      {!editando && (
        <nav className="pestanas" aria-label="Secciones">
          {PESTANAS.map((p) => (
            <button
              key={p.id}
              className="pestana"
              aria-current={pestana === p.id ? 'page' : undefined}
              onClick={() => setPestana(p.id)}
            >
              <span className="pestana-icono" aria-hidden="true">
                {p.icono}
              </span>
              {p.texto}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
