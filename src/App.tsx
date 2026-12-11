import { isAuthRetryableFetchError, type Session } from '@supabase/supabase-js';
import type { CSSProperties, ReactNode } from 'react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Ajustes } from './componentes/Ajustes';
import { AvisoError } from './componentes/Estados';
import { FormularioMovimiento } from './componentes/FormularioMovimiento';
import { Historial } from './componentes/Historial';
import {
  IconoAjustes,
  IconoApuntar,
  IconoHistorial,
  IconoPatrimonio,
  IconoResumen,
} from './componentes/Iconos';
import { Login } from './componentes/Login';
import { Patrimonio } from './componentes/Patrimonio';
import { Resumen } from './componentes/Resumen';
import { SelectorMes } from './componentes/SelectorMes';
import {
  actualizarMovimiento,
  cargarCategorias,
  cargarMovimientos,
  borrarMovimiento,
  cargarNotas,
  cargarSubcategorias,
  generarRecurrentes,
  registrarError,
  subirMovimiento,
  supabase,
} from './lib/api';
import {
  corregirEnCola,
  crearId,
  describirApunte,
  etiquetasCola,
  fusionarCola,
  guardarCola,
  guardarDatos,
  leerCola,
  leerDatos,
  usarUsuario,
} from './lib/cola';
import { esSinConexion } from './lib/errores';
import { precargaDeEnlace } from './lib/interpretar';
import { hoy, mesDe, paginasEntre, sumarMeses } from './lib/fechas';
import { MESES_EVOLUCION, ordenarCategorias } from './lib/resumen';
import type { Categoria, DatosMovimiento, Movimiento, NotaMes, Subcategoria } from './lib/tipos';
import { conTransicion, pasarPaginas } from './lib/transicion';

type Pestana = 'apuntar' | 'historial' | 'resumen' | 'patrimonio' | 'ajustes';

const PESTANAS: { id: Pestana; texto: string; icono: ReactNode }[] = [
  { id: 'apuntar', texto: 'Apuntar', icono: <IconoApuntar /> },
  { id: 'historial', texto: 'Historial', icono: <IconoHistorial /> },
  { id: 'resumen', texto: 'Resumen', icono: <IconoResumen /> },
  { id: 'patrimonio', texto: 'Patrimonio', icono: <IconoPatrimonio /> },
  { id: 'ajustes', texto: 'Ajustes', icono: <IconoAjustes /> },
];

export default function App() {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [listo, setListo] = useState(false);
  // Con el token caducado y sin red no se puede renovar, pero la sesión sigue guardada: no es un login.
  const [sinRenovar, setSinRenovar] = useState(false);

  const refSesion = useRef<Session | null>(null);

  useEffect(() => {
    // Antes de pintar la app: lo que lee del móvil depende de quién ha entrado.
    supabase.auth.getSession().then(({ data, error }) => {
      usarUsuario(data.session?.user.id);
      refSesion.current = data.session;
      setSesion(data.session);
      setSinRenovar(!data.session && isAuthRetryableFetchError(error));
      setListo(true);
    });
    const { data } = supabase.auth.onAuthStateChange((evento, nueva) => {
      const entra = evento === 'SIGNED_IN' && nueva && !refSesion.current;
      refSesion.current = nueva;
      const aplicar = () => {
        usarUsuario(nueva?.user.id);
        setSesion(nueva);
        if (evento === 'SIGNED_OUT' || nueva) setSinRenovar(false);
      };
      if (!entra) return aplicar();
      // Al entrar se abre la libreta. La barra del sistema no se anima: sigue verde mientras se ve la tapa.
      const barra = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
      const tapa = barra.content;
      const transicion = conTransicion(aplicar, 'abrir');
      if (!transicion) return;
      // Al acabar de pintar la app, el login ya ha devuelto la barra al papel: se guarda y se deja en verde.
      let papel = tapa;
      transicion.updateCallbackDone.finally(() => {
        papel = barra.content;
        barra.content = tapa;
      });
      transicion.finished.finally(() => (barra.content = papel));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!listo) return null;
  return sesion || sinRenovar ? <Principal email={sesion?.user.email ?? ''} /> : <Login />;
}

function Principal({ email }: { email: string }) {
  const [pestana, setPestana] = useState<Pestana>('apuntar');
  const [anual, setAnual] = useState(false);
  const refPestana = useRef(pestana);
  const [dia, setDia] = useState(hoy);
  const [mes, setMes] = useState(() => mesDe(hoy()));
  // Se empieza con lo último guardado: sin conexión la app sirve igual y con ella abre al instante.
  const [categorias, setCategorias] = useState<Categoria[]>(() => leerDatos().categorias);
  const [subcategorias, setSubcategorias] = useState<Subcategoria[]>(() => leerDatos().subcategorias);
  const [movimientos, setMovimientos] = useState<Movimiento[]>(() => leerDatos().recientes);
  const [recientes, setRecientes] = useState<Movimiento[]>(() => leerDatos().recientes);
  const [notas, setNotas] = useState<NotaMes[]>(() => leerDatos().notas ?? []);
  const [cola, setCola] = useState<Movimiento[]>(leerCola);
  const [sinRed, setSinRed] = useState(false);
  const [cargando, setCargando] = useState(true);
  // `error` es que no se pudo cargar y dura hasta que se pueda; `aviso` es un fallo puntual y se cierra.
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [rechazados, setRechazados] = useState<string[]>([]);
  const [rechazo, setRechazo] = useState<{ id: string; texto: string } | null>(null);
  const [editando, setEditando] = useState<Movimiento | null>(null);
  const [filtro, setFiltro] = useState<string | null>(null);
  // El día del calendario de Resumen al que va Historial.
  const [irADia, setIrADia] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  // `?categoria=cafes&importe=2,40` o algo compartido desde otra app: rellena Apuntar una vez.
  const [precarga] = useState(() =>
    precargaDeEnlace(new URLSearchParams(window.location.search), leerDatos().categorias),
  );

  // La dirección vuelve a ser la de siempre: recargar no debe rellenar otra vez.
  useEffect(() => {
    if (window.location.search)
      window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);

  const refDia = useRef(dia);
  const refScroll = useRef(0);
  const refSubiendo = useRef(false);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  /** Sube lo pendiente en orden. Lo que falla se queda en la cola: nunca se pierde un apunte. */
  const subirCola = useCallback(async () => {
    if (refSubiendo.current) return;
    refSubiendo.current = true;
    const probados = new Set<string>();
    let subidos = 0;
    for (;;) {
      // Se relee en cada vuelta: mientras se sube se puede apuntar o deshacer.
      const siguiente = leerCola().find((m) => !probados.has(m.id));
      if (!siguiente) break;
      probados.add(siguiente.id);
      try {
        await (siguiente.borrado ? borrarMovimiento(siguiente.id) : subirMovimiento(siguiente));
        const actual = leerCola().find((m) => m.id === siguiente.id);
        // Si se ha corregido mientras subía, lo que manda es la corrección.
        if (actual && JSON.stringify(actual) !== JSON.stringify(siguiente)) {
          probados.delete(siguiente.id);
          continue;
        }
        const restantes = leerCola().filter((m) => m.id !== siguiente.id);
        guardarCola(restantes);
        setCola(restantes);
        setRechazados((lista) => lista.filter((id) => id !== siguiente.id));
        setRechazo((actual) => (actual?.id === siguiente.id ? null : actual));
        // Sale de la cola antes de que llegue la recarga: así no desaparece (ni vuelve, si era un borrado) entretanto.
        const alDia = (lista: Movimiento[]) => {
          const resto = lista.filter((m) => m.id !== siguiente.id);
          return actual && !actual.borrado ? [actual, ...resto] : resto;
        };
        setRecientes(alDia);
        setMovimientos(alDia);
        subidos++;
      } catch (e) {
        if (esSinConexion(e as Error)) {
          setSinRed(true);
          break;
        }
        setRechazados((lista) => [...lista.filter((id) => id !== siguiente.id), siguiente.id]);
        console.error(e);
        // Sin importe ni nota: solo lo que dice el servidor.
        registrarError(`Cola: ${(e as Error).message}`, (e as Error).stack);
        setRechazo({
          id: siguiente.id,
          texto: `No se ha podido ${siguiente.borrado ? 'borrar' : 'subir'} ${describirApunte(siguiente, leerDatos().categorias)}.`,
        });
      }
    }
    refSubiendo.current = false;
    if (subidos > 0) recargar();
  }, [recargar]);

  // Al volver la conexión se sube lo pendiente y se ponen al día los datos.
  useEffect(() => {
    function alConectar() {
      subirCola();
      recargar();
    }
    window.addEventListener('online', alConectar);
    return () => window.removeEventListener('online', alConectar);
  }, [recargar, subirCola]);

  // En el móvil la app puede seguir abierta de un día para otro: al volver a ella se pone al día.
  useEffect(() => {
    function alVolver() {
      if (document.visibilityState !== 'visible') return;
      setDia(hoy());
      subirCola();
    }
    subirCola();
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [subirCola]);

  // Si estabas viendo el mes en curso y empieza otro, pasa al nuevo.
  useEffect(() => {
    const anterior = mesDe(refDia.current);
    refDia.current = dia;
    setMes((actual) => (actual === anterior ? mesDe(dia) : actual));
  }, [dia]);

  const crearRecurrentes = useCallback(() => {
    generarRecurrentes()
      .then((creados) => {
        if (creados > 0) recargar();
      })
      .catch((e: Error) => {
        // Sin conexión no es un error: se generarán al volver a abrir la app.
        if (!esSinConexion(e)) setAviso(`No se pudieron generar los recurrentes: ${e.message}`);
      });
  }, [recargar]);

  // Al abrir la app, y cada día nuevo, se crean los recurrentes que ya han vencido.
  useEffect(() => {
    crearRecurrentes();
  }, [dia, crearRecurrentes]);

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
    // Los mismos meses que necesita Resumen: sin conexión, el mes en curso se ve completo.
    cargarMovimientos(`${sumarMeses(mesDe(dia), 1 - MESES_EVOLUCION)}-01`)
      .then((movs) => {
        guardarDatos({ recientes: movs });
        if (vigente) setRecientes(movs);
      })
      // Sin ellos se puede apuntar igual; el fallo de conexión ya lo cuenta la carga principal.
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [dia, version]);

  // Aparte de la carga principal: sin notas, la app sirve igual.
  useEffect(() => {
    cargarNotas()
      .then((lista) => {
        setNotas(lista);
        guardarDatos({ notas: lista });
      })
      .catch(() => {});
  }, [version]);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    Promise.all([
      cargarCategorias(),
      cargarSubcategorias(),
      // También los meses siguientes: el gráfico de Resumen no se mueve al elegir un mes de los que enseña.
      cargarMovimientos(
        `${sumarMeses(mes, 1 - MESES_EVOLUCION)}-01`,
        `${sumarMeses(mes, MESES_EVOLUCION)}-01`,
      ),
    ])
      .then(([cats, subs, movs]) => {
        if (!vigente) return;
        setCategorias(ordenarCategorias(cats));
        setSubcategorias(subs);
        setMovimientos(movs);
        setError(null);
        setSinRed(false);
        guardarDatos({ categorias: ordenarCategorias(cats), subcategorias: subs });
      })
      .catch((e: Error) => {
        if (!vigente) return;
        const guardados = leerDatos();
        if (esSinConexion(e) && guardados.categorias.length > 0) {
          setSinRed(true);
          setError(null);
          setMovimientos(guardados.recientes);
        } else {
          setError(`No se pudieron cargar los datos: ${e.message}`);
        }
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [mes, version]);

  /** Queda guardado en el móvil antes de intentar subirlo, así que apuntar nunca espera a la red. */
  function apuntar(datos: DatosMovimiento): Movimiento {
    const movimiento = { ...datos, id: crearId(), recurrente_id: null };
    const nueva = [...leerCola(), movimiento];
    guardarCola(nueva);
    setCola(nueva);
    subirCola();
    return movimiento;
  }

  async function borrar(id: string) {
    const enCola = leerCola().find((m) => m.id === id);
    const pendiente = enCola !== undefined;
    const original = enCola ?? movimientos.find((m) => m.id === id) ?? recientes.find((m) => m.id === id);
    const restantes = leerCola().filter((m) => m.id !== id);
    guardarCola(restantes);
    setCola(restantes);
    setRechazo((actual) => (actual?.id === id ? null : actual));
    // Desaparece al momento, con el total ya bajado, sin esperar al servidor.
    const antes = { recientes, movimientos };
    setRecientes((lista) => lista.filter((m) => m.id !== id));
    setMovimientos((lista) => lista.filter((m) => m.id !== id));
    try {
      // Aunque estuviera en la cola, su subida puede haber llegado justo antes de deshacer.
      await borrarMovimiento(id);
    } catch (e) {
      if (esSinConexion(e as Error) && original) {
        // Sin red se apunta el borrado en la cola; si nunca llegó al servidor, borrarlo luego no hace nada.
        const nueva = [...leerCola(), { ...original, borrado: true as const }];
        guardarCola(nueva);
        setCola(nueva);
        setSinRed(true);
      } else if (!pendiente) {
        // Si seguía en la cola ya está quitado: lo normal es que nunca llegara al servidor.
        setRecientes(antes.recientes);
        setMovimientos(antes.movimientos);
        throw e;
      }
    }
    recargar();
  }

  async function actualizar(datos: DatosMovimiento, id: string) {
    if (!leerCola().some((m) => m.id === id)) {
      try {
        await actualizarMovimiento(datos, id);
        return;
      } catch (e) {
        const original = movimientos.find((m) => m.id === id) ?? recientes.find((m) => m.id === id);
        if (!esSinConexion(e as Error) || !original) throw e;
        // Sin red entra entero en la cola: al subirlo, el `upsert` por id sobrescribe el que había.
        guardarCola([...leerCola(), original]);
        setSinRed(true);
      }
    }
    const nueva = corregirEnCola(leerCola(), id, datos);
    guardarCola(nueva);
    setCola(nueva);
    setRechazo((actual) => (actual?.id === id ? null : actual));
    subirCola();
  }

  function reintentar() {
    setAviso(null);
    subirCola();
    crearRecurrentes();
    recargar();
  }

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

  function cambiarPestana(nueva: Pestana, filtroNuevo: string | null = null, dia: string | null = null) {
    function cambiar() {
      setPestana(nueva);
      setFiltro(filtroNuevo);
      setIrADia(dia);
      refScroll.current = 0;
      window.scrollTo(0, 0);
    }
    // Con toques seguidos el estado aún no ha cambiado: la pestaña de partida es la última pedida.
    const antes = PESTANAS.findIndex((p) => p.id === refPestana.current);
    const despues = PESTANAS.findIndex((p) => p.id === nueva);
    refPestana.current = nueva;
    // Ir a un marcapáginas abre por ahí de una vez: pasa una sola página, hacia el lado de la pestaña elegida.
    if (antes === despues) cambiar();
    else pasarPaginas([cambiar], despues > antes ? 'adelante' : 'atras');
  }

  function cambiarMes(nuevo: string) {
    // Cada mes es una página: de septiembre a noviembre se pasan dos, viendo octubre entre medias.
    if (nuevo === mes) return;
    pasarPaginas(
      paginasEntre(mes, nuevo).map((m) => () => setMes(m)),
      nuevo > mes ? 'adelante' : 'atras',
    );
  }

  function verCategoria(categoriaId: string) {
    cambiarPestana('historial', categoriaId);
  }

  const errorCarga = error && <AvisoError onReintentar={reintentar}>{error}</AvisoError>;
  const avisos = (error || rechazo || aviso) && (
    <>
      {errorCarga}
      {rechazo && (
        <AvisoError
          onCorregir={() => {
            const m = leerCola().find((p) => p.id === rechazo.id);
            if (m) abrirEdicion(m);
          }}
          onCerrar={() => setRechazo(null)}
        >
          {rechazo.texto}
        </AvisoError>
      )}
      {aviso && (
        <AvisoError onReintentar={reintentar} onCerrar={() => setAviso(null)}>
          {aviso}
        </AvisoError>
      )}
    </>
  );
  const pendientes = etiquetasCola(cola, rechazados, sinRed);

  return (
    <>
      <main className="pagina">
        {editando && (
          <FormularioMovimiento
            key={editando.id}
            categorias={categorias}
            subcategorias={subcategorias}
            movimientos={fusionarCola(recientes, cola)}
            dia={dia}
            inicial={editando}
            avisos={errorCarga}
            onGuardado={terminarEdicion}
            onActualizar={actualizar}
            onBorrar={borrar}
            onCancelar={cerrarEdicion}
          />
        )}

        <div hidden={editando !== null || pestana !== 'apuntar'}>
          <FormularioMovimiento
            categorias={categorias}
            subcategorias={subcategorias}
            cargando={cargando}
            fallo={error !== null}
            movimientos={fusionarCola(recientes, cola)}
            pendientes={pendientes}
            dia={dia}
            precarga={precarga}
            avisos={avisos}
            onGuardado={recargar}
            onApuntar={apuntar}
            onDeshacer={borrar}
            onEditar={abrirEdicion}
            onAjustes={() => cambiarPestana('ajustes')}
          />
        </div>

        {!editando && (
          <>
            {pestana !== 'apuntar' && avisos}
            {(pestana === 'historial' || (pestana === 'resumen' && !anual)) && (
              <SelectorMes mes={mes} onCambio={cambiarMes} />
            )}
            {sinRed && (pestana === 'historial' || pestana === 'resumen') && (
              <p className="sin-red" role="status">
                Sin conexión: ves lo último guardado.
                {cola.some((m) => !rechazados.includes(m.id)) &&
                  ' Tus apuntes están guardados en el móvil y se subirán solos.'}
              </p>
            )}
            <div className={cargando ? 'recargando' : undefined}>
              {pestana === 'historial' && (
                <Historial
                  movimientos={fusionarCola(movimientos, cola)}
                  pendientes={pendientes}
                  categorias={categorias}
                  subcategorias={subcategorias}
                  mes={mes}
                  cargando={cargando}
                  fallo={error !== null}
                  filtro={filtro}
                  irADia={irADia}
                  onFiltro={setFiltro}
                  onEditar={abrirEdicion}
                  onApuntar={() => cambiarPestana('apuntar')}
                />
              )}
              {pestana === 'resumen' && (
                <Resumen
                  movimientos={fusionarCola(movimientos, cola)}
                  categorias={categorias}
                  notas={notas}
                  mes={mes}
                  dia={dia}
                  cargando={cargando}
                  fallo={error !== null}
                  anual={anual}
                  onAnual={setAnual}
                  onMes={setMes}
                  onVerCategoria={verCategoria}
                  onVerDia={(fecha) => cambiarPestana('historial', null, fecha)}
                  onCambioNotas={recargar}
                  onApuntar={() => cambiarPestana('apuntar')}
                />
              )}
            </div>
            {pestana === 'patrimonio' && <Patrimonio dia={dia} cola={cola} version={version} />}
            {pestana === 'ajustes' && (
              <Ajustes
                email={email}
                categorias={categorias}
                subcategorias={subcategorias}
                movimientos={recientes}
                onCambio={recargar}
              />
            )}
          </>
        )}
      </main>

      {!editando && (
        <nav className="pestanas" aria-label="Secciones">
          {PESTANAS.map((p) => (
            <button
              key={p.id}
              className="pestana"
              style={{ '--cinta': `var(--cinta-${p.id})` } as CSSProperties}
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
      <div className="pliegue" aria-hidden="true" />
    </>
  );
}
