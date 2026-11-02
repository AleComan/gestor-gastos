import type { Session } from '@supabase/supabase-js';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Ajustes } from './componentes/Ajustes';
import { FormularioMovimiento } from './componentes/FormularioMovimiento';
import { Historial } from './componentes/Historial';
import { IconoAjustes, IconoApuntar, IconoHistorial, IconoResumen } from './componentes/Iconos';
import { Login } from './componentes/Login';
import { Resumen } from './componentes/Resumen';
import { SelectorMes } from './componentes/SelectorMes';
import {
  cargarCategorias,
  cargarMovimientos,
  cargarSubcategorias,
  generarRecurrentes,
  supabase,
} from './lib/api';
import { hoy, mesDe, sumarMeses } from './lib/fechas';
import { MESES_EVOLUCION, ordenarCategorias } from './lib/resumen';
import type { Categoria, Movimiento, Subcategoria } from './lib/tipos';

type Pestana = 'apuntar' | 'historial' | 'resumen' | 'ajustes';

const PESTANAS: { id: Pestana; texto: string; icono: ReactNode }[] = [
  { id: 'apuntar', texto: 'Apuntar', icono: <IconoApuntar /> },
  { id: 'historial', texto: 'Historial', icono: <IconoHistorial /> },
  { id: 'resumen', texto: 'Resumen', icono: <IconoResumen /> },
  { id: 'ajustes', texto: 'Ajustes', icono: <IconoAjustes /> },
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
  const [dia, setDia] = useState(hoy);
  const [mes, setMes] = useState(() => mesDe(hoy()));
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [subcategorias, setSubcategorias] = useState<Subcategoria[]>([]);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [recientes, setRecientes] = useState<Movimiento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState<Movimiento | null>(null);
  const [filtro, setFiltro] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const refDia = useRef(dia);
  const refScroll = useRef(0);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  // En el móvil la app puede seguir abierta de un día para otro: al volver a ella se pone al día.
  useEffect(() => {
    function alVolver() {
      if (document.visibilityState === 'visible') setDia(hoy());
    }
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, []);

  // Si estabas viendo el mes en curso y empieza otro, pasa al nuevo.
  useEffect(() => {
    const anterior = mesDe(refDia.current);
    refDia.current = dia;
    setMes((actual) => (actual === anterior ? mesDe(dia) : actual));
  }, [dia]);

  // Al abrir la app, y cada día nuevo, se crean los recurrentes que ya han vencido.
  useEffect(() => {
    generarRecurrentes()
      .then((creados) => {
        if (creados > 0) recargar();
      })
      .catch((e: Error) => setError(`No se pudieron generar los recurrentes: ${e.message}`));
  }, [dia, recargar]);

  // La tecla atrás del móvil cierra la edición en vez de salir de la app.
  useEffect(() => {
    const alRetroceder = () => setEditando(null);
    window.addEventListener('popstate', alRetroceder);
    return () => window.removeEventListener('popstate', alRetroceder);
  }, []);

  // Editar abre arriba del todo y, al terminar, vuelves al punto de la lista en el que estabas.
  useLayoutEffect(() => {
    window.scrollTo(0, editando ? 0 : refScroll.current);
  }, [editando]);

  // Apuntar necesita lo último aunque en Historial o Resumen se esté viendo un mes antiguo.
  useEffect(() => {
    let vigente = true;
    cargarMovimientos(`${sumarMeses(mesDe(dia), -2)}-01`)
      .then((movs) => {
        if (vigente) setRecientes(movs);
      })
      // Sin ellos se puede apuntar igual; el fallo de conexión ya lo cuenta la carga principal.
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [dia, version]);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    Promise.all([
      cargarCategorias(),
      cargarSubcategorias(),
      cargarMovimientos(`${sumarMeses(mes, 1 - MESES_EVOLUCION)}-01`, `${sumarMeses(mes, 1)}-01`),
    ])
      .then(([cats, subs, movs]) => {
        if (!vigente) return;
        setCategorias(ordenarCategorias(cats));
        setSubcategorias(subs);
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

  function abrirEdicion(m: Movimiento) {
    refScroll.current = window.scrollY;
    window.history.pushState({ editando: true }, '');
    setEditando(m);
  }

  function cerrarEdicion() {
    // Retroceder dispara `popstate`, que quita la edición, y no deja una entrada de más en el historial.
    window.history.back();
  }

  function terminarEdicion() {
    cerrarEdicion();
    recargar();
  }

  function cambiarPestana(nueva: Pestana) {
    setPestana(nueva);
    setFiltro(null);
    refScroll.current = 0;
    window.scrollTo(0, 0);
  }

  function verCategoria(categoriaId: string) {
    cambiarPestana('historial');
    setFiltro(categoriaId);
  }

  return (
    <>
      <main className="pagina">
        {error && (
          <p className="aviso aviso-error aviso-arriba" role="alert">
            {error}{' '}
            <button className="enlace" onClick={recargar}>
              Reintentar
            </button>
          </p>
        )}

        {editando && (
          <FormularioMovimiento
            key={editando.id}
            categorias={categorias}
            subcategorias={subcategorias}
            movimientos={recientes}
            dia={dia}
            inicial={editando}
            onGuardado={terminarEdicion}
            onCancelar={cerrarEdicion}
          />
        )}

        <div hidden={editando !== null || pestana !== 'apuntar'}>
          <FormularioMovimiento
            categorias={categorias}
            subcategorias={subcategorias}
            cargando={cargando}
            fallo={error !== null}
            movimientos={recientes}
            dia={dia}
            onGuardado={recargar}
            onEditar={abrirEdicion}
          />
        </div>

        {!editando && (
          <>
            {(pestana === 'historial' || pestana === 'resumen') && (
              <SelectorMes mes={mes} onCambio={setMes} />
            )}
            <div className={cargando ? 'recargando' : undefined}>
              {pestana === 'historial' && (
                <Historial
                  movimientos={movimientos}
                  categorias={categorias}
                  subcategorias={subcategorias}
                  mes={mes}
                  cargando={cargando}
                  fallo={error !== null}
                  filtro={filtro}
                  onFiltro={setFiltro}
                  onEditar={abrirEdicion}
                  onApuntar={() => cambiarPestana('apuntar')}
                />
              )}
              {pestana === 'resumen' && (
                <Resumen
                  movimientos={movimientos}
                  categorias={categorias}
                  mes={mes}
                  cargando={cargando}
                  fallo={error !== null}
                  onMes={setMes}
                  onVerCategoria={verCategoria}
                />
              )}
            </div>
            {pestana === 'ajustes' && (
              <Ajustes
                email={email}
                categorias={categorias}
                subcategorias={subcategorias}
                onCambio={recargar}
              />
            )}
          </>
        )}
      </main>

      {!editando && (
        <nav className="pestanas" aria-label="Secciones">
          <span
            className="pestana-indicador"
            style={{ transform: `translateX(${PESTANAS.findIndex((p) => p.id === pestana) * 100}%)` }}
          />
          {PESTANAS.map((p) => (
            <button
              key={p.id}
              className="pestana"
              aria-current={pestana === p.id ? 'page' : undefined}
              onClick={() => cambiarPestana(p.id)}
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
