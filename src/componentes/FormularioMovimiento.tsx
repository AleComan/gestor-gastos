import {
  type AnimationEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { iniciarTransicion, sinMovimiento } from '../lib/transicion';
import { diaAnterior, fechaCorta, hoy } from '../lib/fechas';
import {
  centimosATexto,
  formatearEuros,
  importeParaVer,
  parsearImporte,
  parteEntre,
  teclearImporte,
} from '../lib/importes';
import { describirApunte, guardarRejilla, leerRejilla } from '../lib/cola';
import { interpretarTexto, type Precarga } from '../lib/interpretar';
import { ayerSinApuntar, categoriaPorImporte, huecosRejilla, importesHabituales } from '../lib/resumen';
import {
  type Categoria,
  type DatosMovimiento,
  type Movimiento,
  type Subcategoria,
  type Tipo,
  type TipoGasto,
  TIPOS_GASTO,
  tipoGastoAlElegir,
} from '../lib/tipos';
import { BotonBorrar } from './BotonBorrar';
import { AvisoError } from './Estados';
import { FilaMovimiento } from './FilaMovimiento';
import { Hoja } from './Hoja';
import {
  IconoBorrarTecla,
  IconoCalendario,
  IconoCategoria,
  IconoCerrar,
  IconoMicro,
  IconoPapelera,
  IconoSiguiente,
  IconoTodas,
} from './Iconos';
import { SelectorTipoGasto } from './SelectorTipoGasto';

const DURACION_DESHACER_MS = 8000;
const CELDAS_CATEGORIA = 6;
const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'borrar'];
const LARGO_CIFRA_NORMAL = 8;
const SIN_TOQUE_DESHACER_MS = 500;
const AUSENCIA_VUELVE_A_HOY_MS = 5 * 60 * 1000;
// Lo que dura el tachado al deshacer, igual que `--normal`.
const TACHAR_MS = 400;

// El reconocimiento de voz del navegador: Chrome lo tiene con prefijo y TypeScript aún no trae sus tipos.
interface Reconocedor {
  lang: string;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
const ventanaVoz = window as unknown as {
  SpeechRecognition?: new () => Reconocedor;
  webkitSpeechRecognition?: new () => Reconocedor;
};
const Reconocimiento = ventanaVoz.SpeechRecognition ?? ventanaVoz.webkitSpeechRecognition;

const ERRORES_DICTADO: Record<string, string> = {
  'not-allowed': 'La app no tiene permiso para usar el micrófono.',
  'service-not-allowed': 'La app no tiene permiso para usar el micrófono.',
  network: 'Dictar necesita conexión.',
  'no-speech': 'No se ha oído nada. Vuelve a probar.',
};

interface Props {
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  cargando?: boolean;
  /** Si no se pudo cargar, no se dice que no hay categorías: el aviso de error ya lo cuenta. */
  fallo?: boolean;
  /** Los últimos movimientos: de ellos salen la página del día y las categorías más usadas. */
  movimientos?: Movimiento[];
  /** Fecha de hoy, que cambia si la app sigue abierta de un día para otro. */
  dia?: string;
  /** Lo apuntado que aún no se ha subido, con lo que hay que contar en su fila. */
  pendientes?: Map<string, string>;
  inicial?: Movimiento;
  /** Lo que llega de un enlace, una pegatina NFC o algo compartido desde otra app: se rellena al abrir. */
  precarga?: Precarga | null;
  /** Los avisos de la app: esta pantalla no se desplaza, así que tienen que ir dentro. */
  avisos?: ReactNode;
  onGuardado: () => void;
  onApuntar?: (datos: DatosMovimiento) => Movimiento;
  onDeshacer?: (id: string) => Promise<void>;
  onActualizar?: (datos: DatosMovimiento, id: string) => Promise<void>;
  onBorrar?: (id: string) => Promise<void>;
  onCancelar?: () => void;
  onEditar?: (m: Movimiento) => void;
  onAjustes?: () => void;
}

export function FormularioMovimiento({
  categorias,
  subcategorias,
  cargando = false,
  fallo = false,
  movimientos = [],
  dia,
  pendientes = new Map(),
  inicial,
  precarga,
  avisos,
  onGuardado,
  onApuntar,
  onDeshacer,
  onActualizar,
  onBorrar,
  onCancelar,
  onEditar,
  onAjustes,
}: Props) {
  const categoriaPrecargada = categorias.find((c) => c.id === precarga?.categoriaId);
  const [tipo, setTipo] = useState<Tipo>(inicial?.tipo ?? categoriaPrecargada?.tipo ?? 'gasto');
  const [total, setTotal] = useState(() =>
    inicial
      ? centimosATexto(inicial.pagado_centimos ?? inicial.importe_centimos)
      : precarga?.centimos
        ? centimosATexto(precarga.centimos)
        : '',
  );
  const [dividido, setDividido] = useState(inicial?.pagado_centimos != null);
  const [miParte, setMiParte] = useState(() =>
    inicial?.pagado_centimos != null ? centimosATexto(inicial.importe_centimos) : '',
  );
  const [categoriaId, setCategoriaId] = useState(inicial?.categoria_id ?? categoriaPrecargada?.id ?? '');
  const [subcategoriaId, setSubcategoriaId] = useState(inicial?.subcategoria_id ?? '');
  const [tipoGasto, setTipoGasto] = useState<TipoGasto | null>(
    inicial ? inicial.tipo_gasto : (categoriaPrecargada?.tipo_gasto_defecto ?? null),
  );
  const [fecha, setFecha] = useState(inicial?.fecha ?? dia ?? hoy());
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? precarga?.nota ?? '');
  const [escuchando, setEscuchando] = useState(false);
  const refReconocedor = useRef<Reconocedor | null>(null);
  const [hoja, setHoja] = useState<'categorias' | 'detalles' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [ultimo, setUltimo] = useState<string | null>(null);
  const [anuncio, setAnuncio] = useState('');
  // Cuenta las teclas que escriben: solo la cifra recién tecleada entra con animación, al borrar no se mueve nada.
  const [tecleo, setTecleo] = useState(0);
  const [tachado, setTachado] = useState<string | null>(null);
  const [sacudir, setSacudir] = useState<'importe' | 'categorias' | 'detalles' | null>(null);
  const refVolando = useRef(false);
  const refRenglones = useRef<HTMLUListElement>(null);
  const refDia = useRef(dia);
  const refApuntadoEn = useRef(0);

  // Al empezar otro día la página vuelve a hoy, aunque se hubiera elegido otra fecha.
  useEffect(() => {
    if (!inicial && dia && dia !== refDia.current) setFecha(dia);
    refDia.current = dia;
  }, [dia, inicial]);

  // Otro día elegido sirve para una tanda seguida; tras un rato fuera, el gasto siguiente ya es de hoy.
  useEffect(() => {
    if (inicial) return;
    let salidaEn = 0;
    function alCambiarVisibilidad() {
      if (document.visibilityState === 'hidden') salidaEn = Date.now();
      else if (salidaEn && Date.now() - salidaEn >= AUSENCIA_VUELVE_A_HOY_MS) setFecha(hoy());
    }
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    return () => document.removeEventListener('visibilitychange', alCambiarVisibilidad);
  }, [inicial]);

  useEffect(() => {
    if (!ultimo) return;
    const temporizador = setTimeout(() => setUltimo(null), DURACION_DESHACER_MS);
    return () => clearTimeout(temporizador);
  }, [ultimo]);

  const hoyEs = dia ?? hoy();
  const ayer = diaAnterior(hoyEs);
  const porId = new Map(categorias.map((c) => [c.id, c]));
  const nombreDelDia = fecha === hoyEs ? 'Hoy' : fecha === ayer ? 'Ayer' : fechaCorta(fecha);

  const renglones = inicial
    ? []
    : movimientos
        .filter((m) => m.fecha === fecha)
        .sort((a, b) => Number(b.id === (ultimo ?? tachado)) - Number(a.id === (ultimo ?? tachado)))
        .reverse();
  const gastadoDia = renglones.reduce((s, m) => s + (m.tipo === 'gasto' ? m.importe_centimos : 0), 0);
  // Solo con la página de hoy en blanco: en cuanto se apunta algo, ya no estorba.
  const olvidoAyer =
    !inicial && !cargando && fecha === hoyEs && renglones.length === 0 && ayerSinApuntar(movimientos, hoyEs);

  // Lo último queda abajo, justo encima del importe que se va a escribir. Un aviso encoge la lista.
  useLayoutEffect(() => {
    const lista = refRenglones.current;
    if (lista) lista.scrollTop = lista.scrollHeight;
  }, [renglones.length, fecha, Boolean(avisos), Boolean(error)]);

  const delTipo = categorias.filter((c) => c.tipo === tipo);
  const subsDeCategoria = subcategorias.filter((s) => s.categoria_id === categoriaId);
  const cabenTodas = delTipo.length <= CELDAS_CATEGORIA;
  // Cada una se queda en su hueco y se encuentra sin mirar.
  const enRejilla = cabenTodas
    ? delTipo
    : huecosRejilla(
        leerRejilla(tipo),
        movimientos,
        tipo,
        delTipo.map((c) => c.id),
        CELDAS_CATEGORIA - 1,
      ).map((id) => porId.get(id)!);
  const claveRejilla = enRejilla.map((c) => c.id).join();
  // Elegir una categoría de fuera no la mete en la rejilla: se enseña en la celda de Todas.
  const elegidaFuera = enRejilla.some((c) => c.id === categoriaId)
    ? undefined
    : delTipo.find((c) => c.id === categoriaId);

  useEffect(() => {
    if (!inicial && !cargando && !cabenTodas) guardarRejilla(tipo, claveRejilla.split(','));
  }, [inicial, cargando, cabenTodas, tipo, claveRejilla]);

  const habituales = !inicial && !total && categoriaId ? importesHabituales(movimientos, categoriaId) : [];
  const totalCentimos = parsearImporte(total) ?? 0;
  const sugerida =
    !inicial && !categoriaId && !dividido && totalCentimos
      ? porId.get(categoriaPorImporte(movimientos, tipo, totalCentimos) ?? '')
      : undefined;
  const parteCentimos = parsearImporte(miParte);
  const parteMayor = dividido && parteCentimos !== null && parteCentimos > totalCentimos;
  const parteCuenta = dividido && parteCentimos !== null && parteCentimos < totalCentimos;
  const importe = parteCuenta ? parteCentimos : totalCentimos;
  const nombreCategoria = porId.get(categoriaId)?.nombre;

  const falta = !totalCentimos
    ? 'Escribe el importe'
    : !categoriaId
      ? 'Elige la categoría'
      : dividido && parteCentimos === null
        ? 'Escribe tu parte en Detalles'
        : parteMayor
          ? 'Tu parte supera lo que pagaste'
          : null;

  const textoBoton = enviando
    ? 'Guardando…'
    : (falta ??
      (inicial
        ? 'Guardar cambios'
        : `Apuntar ${formatearEuros(importe)} en ${nombreCategoria}${fecha === hoyEs ? '' : `, ${nombreDelDia.toLowerCase()}`}`));

  const resumenDetalles = [
    tipo === 'gasto' && TIPOS_GASTO.find((t) => t.valor === tipoGasto)?.etiqueta,
    descripcion.trim() && 'nota',
    dividido && 'tu parte',
  ]
    .filter(Boolean)
    .join(', ');

  function elegirCategoria(id: string) {
    if (id !== categoriaId) {
      setSubcategoriaId('');
      if (!inicial && tipo === 'gasto') {
        const defecto = (x: string) => porId.get(x)?.tipo_gasto_defecto ?? null;
        setTipoGasto(tipoGastoAlElegir(tipoGasto, defecto(categoriaId), defecto(id)));
      }
    }
    setCategoriaId(id);
    setHoja(null);
    setError(null);
  }

  function cambiarTipo(nuevo: Tipo) {
    if (nuevo === tipo) return;
    setTipo(nuevo);
    setCategoriaId('');
    setSubcategoriaId('');
    setError(null);
    if (nuevo === 'ingreso') {
      setDividido(false);
      setTipoGasto(null);
    }
  }

  async function guardar() {
    if (falta || enviando || refVolando.current) return;
    setError(null);
    const datos = {
      tipo,
      categoria_id: categoriaId,
      importe_centimos: importe,
      pagado_centimos: parteCuenta ? totalCentimos : null,
      fecha,
      descripcion: descripcion.trim() || null,
      tipo_gasto: tipo === 'gasto' ? tipoGasto : null,
      subcategoria_id: subcategoriaId || null,
    };
    if (!inicial) {
      // Se apunta ya: la animación solo retrasa lo que se ve, nunca lo que se guarda.
      const id = onApuntar!(datos).id;
      refApuntadoEn.current = Date.now();
      // Un toque corto confirma sin mirar. Sigue el ajuste de animaciones; iOS no vibra.
      if (!sinMovimiento()) navigator.vibrate?.(10);
      setAnuncio(`Apuntado: ${formatearEuros(importe)} en ${nombreCategoria}`);
      const vaciar = () => {
        refVolando.current = false;
        setUltimo(id);
        setTotal('');
        setMiParte('');
        setDividido(false);
        setCategoriaId('');
        setSubcategoriaId('');
        setDescripcion('');
        setTipoGasto(null);
        // Lo normal es un gasto: un ingreso se elige cada vez, para que el siguiente no se apunte como tal sin querer.
        setTipo('gasto');
      };
      if (!document.startViewTransition || sinMovimiento()) return vaciar();
      // La cifra vuela a su renglón. Hasta que se vacía, otro toque no puede apuntarla dos veces.
      refVolando.current = true;
      const raiz = document.documentElement;
      raiz.dataset.vuelo = 'cifra';
      const vuelo = iniciarTransicion(() => {
        raiz.dataset.vuelo = 'renglon';
        flushSync(vaciar);
      });
      vuelo.finished.finally(() => delete raiz.dataset.vuelo);
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await onActualizar!(datos, inicial.id);
      onGuardado();
    } catch (err) {
      setError(`No se ha guardado: ${(err as Error).message}`);
    } finally {
      setEnviando(false);
    }
  }

  async function deshacer(id: string) {
    setUltimo(null);
    // El renglón se tacha antes de irse.
    if (!sinMovimiento()) {
      setTachado(id);
      await new Promise((r) => setTimeout(r, TACHAR_MS));
    }
    try {
      await onDeshacer!(id);
      setAnuncio('Deshecho');
    } catch (err) {
      setError(`No se ha podido deshacer: ${(err as Error).message}`);
    } finally {
      setTachado(null);
    }
  }

  /** Rellena lo que se haya entendido de una frase dictada; lo demás se queda como estaba. */
  function aplicar(p: Precarga) {
    const categoria = porId.get(p.categoriaId ?? '');
    if (categoria) {
      if (categoria.tipo !== tipo) {
        setTipo(categoria.tipo);
        setDividido(false);
      }
      setSubcategoriaId('');
      if (categoria.tipo === 'gasto') setTipoGasto(categoria.tipo_gasto_defecto);
      setCategoriaId(categoria.id);
    }
    if (p.centimos) {
      setTotal(centimosATexto(p.centimos));
      setTecleo((n) => n + 1);
    }
    if (p.nota) setDescripcion(p.nota);
  }

  function dictar() {
    if (escuchando) return refReconocedor.current?.stop();
    const reconocedor = new Reconocimiento!();
    reconocedor.lang = 'es-ES';
    reconocedor.onresult = (e) => {
      const texto = e.results[0][0].transcript;
      const entendido = interpretarTexto(texto, categorias);
      if (!entendido.centimos && !entendido.categoriaId) setError(`No he entendido «${texto}».`);
      else aplicar(entendido);
    };
    reconocedor.onerror = (e) => {
      if (e.error !== 'aborted') setError(ERRORES_DICTADO[e.error] ?? 'No se ha podido dictar.');
    };
    reconocedor.onend = () => setEscuchando(false);
    refReconocedor.current = reconocedor;
    setError(null);
    setEscuchando(true);
    reconocedor.start();
  }

  /** El botón dice lo que falta; tocarlo sacude lo que hay que rellenar. */
  function avisarFalta() {
    setSacudir(
      falta === 'Escribe el importe' ? 'importe' : falta === 'Elige la categoría' ? 'categorias' : 'detalles',
    );
  }

  function pararSacudida(e: AnimationEvent) {
    if (e.target === e.currentTarget) setSacudir(null);
  }

  async function borrar() {
    if (!inicial) return;
    setEnviando(true);
    try {
      await onBorrar!(inicial.id);
      onGuardado();
    } catch (err) {
      setError(`No se ha borrado: ${(err as Error).message}`);
      setEnviando(false);
    }
  }

  /** Avisa al acabar de cerrarse: si entretanto se ha abierto la otra hoja, no la toca. */
  function cerrarHoja(cual: 'categorias' | 'detalles') {
    setHoja((actual) => (actual === cual ? null : actual));
  }

  function cerrarConEnter(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') e.currentTarget.blur();
  }

  const celda = (c: Categoria) => (
    <button
      key={c.id}
      type="button"
      className="categoria"
      aria-pressed={categoriaId === c.id}
      onClick={() => elegirCategoria(c.id)}
    >
      <IconoCategoria valor={c.icono} />
      <span className="categoria-nombre">{c.nombre}</span>
    </button>
  );

  return (
    <div className="apuntar" data-editando={Boolean(inicial)}>
      {!inicial && <h1 className="oculto">Apuntar</h1>}
      {inicial && (
        <header className="apuntar-titulo">
          <button type="button" className="boton-icono" aria-label="Cancelar" onClick={onCancelar}>
            <IconoCerrar />
          </button>
          <h1>Editar movimiento</h1>
          <BotonBorrar
            className="boton-icono boton-peligro"
            ariaLabel="Borrar movimiento"
            disabled={enviando}
            titulo={`¿Borrar ${describirApunte(inicial, categorias)}?`}
            detalle="No se puede deshacer."
            onConfirmar={borrar}
          >
            <IconoPapelera />
          </BotonBorrar>
        </header>
      )}

      <div className="apuntar-cabecera">
        <div className="tipos" role="group" aria-label="Tipo de movimiento">
          {(['gasto', 'ingreso'] as const).map((t) => (
            <button
              key={t}
              type="button"
              data-tipo={t}
              aria-pressed={tipo === t}
              onClick={() => cambiarTipo(t)}
            >
              {t === 'gasto' ? 'Gasto' : 'Ingreso'}
            </button>
          ))}
        </div>
        <div className="fechas" role="group" aria-label="Fecha">
          {[
            ['Hoy', hoyEs],
            ['Ayer', ayer],
          ].map(([texto, valor]) => (
            <button key={texto} type="button" aria-pressed={fecha === valor} onClick={() => setFecha(valor)}>
              {texto}
            </button>
          ))}
          <label className="fecha-otra" data-elegida={fecha !== hoyEs && fecha !== ayer}>
            {fecha !== hoyEs && fecha !== ayer ? fechaCorta(fecha) : <IconoCalendario />}
            <input
              type="date"
              aria-label="Elegir otra fecha"
              value={fecha}
              onChange={(e) => {
                if (e.target.value) setFecha(e.target.value);
              }}
            />
          </label>
        </div>
      </div>

      <div className="apuntar-avisos">
        {avisos}
        {error && <AvisoError onCerrar={() => setError(null)}>{error}</AvisoError>}
        {escuchando && (
          <p className="ayuda" role="status">
            Escuchando… Di el importe y la categoría, como «12,50 en restaurantes». El audio lo procesa
            Google.
          </p>
        )}
      </div>

      {inicial ? (
        <div className="renglones" />
      ) : (
        <section className="renglones" aria-label={`Lo apuntado: ${nombreDelDia}`}>
          <ul className="lista lista-filas" ref={refRenglones}>
            <li className="renglones-titulo">
              <h2>{nombreDelDia}</h2>
              {gastadoDia > 0 && <span>−{formatearEuros(gastadoDia)}</span>}
            </li>
            {olvidoAyer && (
              <li className="renglones-olvido">
                Ayer no apuntaste nada.
                <button type="button" className="enlace" onClick={() => setFecha(ayer)}>
                  Apuntar en ayer
                </button>
              </li>
            )}
            {renglones.map((m) => {
              const categoria = porId.get(m.categoria_id);
              const titulo = m.descripcion || categoria?.nombre;
              const detalle = [
                titulo !== categoria?.nombre ? categoria?.nombre : null,
                subcategorias.find((s) => s.id === m.subcategoria_id)?.nombre,
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <li
                  key={m.id}
                  className="renglon"
                  data-nuevo={m.id === ultimo}
                  data-tachado={m.id === tachado}
                >
                  <FilaMovimiento
                    icono={categoria?.icono}
                    titulo={titulo}
                    detalle={detalle}
                    estado={pendientes.get(m.id)}
                    tipo={m.tipo}
                    centimos={m.importe_centimos}
                    onClick={() => onEditar?.(m)}
                  />
                  {m.id === ultimo && (
                    <button type="button" className="enlace" onClick={() => deshacer(m.id)}>
                      Deshacer
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div
        className="importe"
        data-tipo={tipo}
        data-vacio={!total}
        data-largo={total.length > LARGO_CIFRA_NORMAL}
        data-sacudir={sacudir === 'importe'}
        onAnimationEnd={pararSacudida}
      >
        {!inicial && Reconocimiento && (
          <button
            type="button"
            className="boton-icono dictar"
            aria-label="Dictar el gasto"
            aria-pressed={escuchando}
            onClick={dictar}
          >
            <IconoMicro />
          </button>
        )}
        {dividido && <span className="importe-etiqueta">Lo que pagaste</span>}
        <output aria-label={dividido ? 'Lo que pagaste, en euros' : 'Importe en euros'}>
          {total ? (
            <>
              {importeParaVer(total).slice(0, -1)}
              <span key={tecleo} className="cifra-nueva">
                {importeParaVer(total).slice(-1)}
              </span>
            </>
          ) : (
            '0,00'
          )}
        </output>
        <span className="importe-moneda" aria-hidden="true">
          €
        </span>
      </div>

      <div
        className="categorias"
        role="group"
        aria-label="Categoría"
        data-sacudir={sacudir === 'categorias'}
        onAnimationEnd={pararSacudida}
      >
        {enRejilla.map(celda)}
        {!cabenTodas && (
          <button
            type="button"
            className="categoria"
            aria-pressed={Boolean(elegidaFuera)}
            onClick={() => setHoja('categorias')}
          >
            {elegidaFuera ? <IconoCategoria valor={elegidaFuera.icono} /> : <IconoTodas />}
            <span className="categoria-nombre">{elegidaFuera?.nombre ?? 'Todas'}</span>
          </button>
        )}
        {delTipo.length === 0 && !cargando && !fallo && (
          <p className="ayuda categorias-vacio">
            No hay categorías de este tipo.{' '}
            <button type="button" className="enlace" onClick={onAjustes}>
              Crearlas en Ajustes
            </button>
          </p>
        )}
      </div>

      <div className="apuntar-extra">
        {habituales.length > 0 && (
          <div className="habituales" role="group" aria-label="Importes habituales">
            {habituales.map((centimos) => (
              <button key={centimos} type="button" onClick={() => setTotal(centimosATexto(centimos))}>
                {formatearEuros(centimos)}
              </button>
            ))}
          </div>
        )}
        {sugerida && (
          <div className="habituales" role="group" aria-label="Categoría habitual con este importe">
            <button type="button" onClick={() => elegirCategoria(sugerida.id)}>
              {sugerida.nombre}
            </button>
          </div>
        )}
        <div className="subcategorias" role="group" aria-label="Subcategoría">
          {subsDeCategoria.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={subcategoriaId === s.id}
              onClick={() => setSubcategoriaId(subcategoriaId === s.id ? '' : s.id)}
            >
              {s.nombre}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="abrir-detalles"
          data-sacudir={sacudir === 'detalles'}
          onAnimationEnd={pararSacudida}
          onClick={() => setHoja('detalles')}
        >
          {resumenDetalles ? `${resumenDetalles[0].toUpperCase()}${resumenDetalles.slice(1)}` : 'Detalles'}
          <IconoSiguiente />
        </button>
      </div>

      <div className="teclado" role="group" aria-label="Teclado numérico">
        {TECLAS.map((tecla) => (
          <button
            key={tecla}
            type="button"
            aria-label={tecla === 'borrar' ? 'Borrar' : tecla === ',' ? 'Coma' : undefined}
            onClick={() => {
              setTotal((actual) => teclearImporte(actual, tecla));
              if (tecla !== 'borrar') setTecleo((n) => n + 1);
              setError(null);
            }}
          >
            {tecla === 'borrar' ? <IconoBorrarTecla /> : tecla}
          </button>
        ))}
      </div>

      <div className="apuntar-accion">
        <button
          type="button"
          className="boton boton-principal"
          disabled={enviando}
          aria-disabled={Boolean(falta)}
          onClick={falta ? avisarFalta : guardar}
        >
          {textoBoton}
        </button>
        {ultimo && !total && (
          <button
            type="button"
            className="boton boton-deshacer"
            onClick={() => {
              // Aparece bajo el dedo que acaba de apuntar: un segundo toque sin querer no debe borrarlo.
              if (Date.now() - refApuntadoEn.current >= SIN_TOQUE_DESHACER_MS) deshacer(ultimo);
            }}
          >
            Deshacer
          </button>
        )}
      </div>

      <p className="oculto" role="status">
        {anuncio}
      </p>

      <Hoja
        titulo="Categoría"
        ligera
        abierta={hoja === 'categorias'}
        onCerrar={() => cerrarHoja('categorias')}
      >
        <div className="categorias">{delTipo.map(celda)}</div>
      </Hoja>

      {/* Lo que se escribe aquí vive en esta pantalla: cerrarla no pierde nada. */}
      <Hoja titulo="Detalles" ligera abierta={hoja === 'detalles'} onCerrar={() => cerrarHoja('detalles')}>
        <div className="formulario">
          <label className="campo">
            Nota (opcional)
            <input
              value={descripcion}
              maxLength={200}
              enterKeyHint="done"
              onKeyDown={cerrarConEnter}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </label>
          {tipo === 'gasto' && <SelectorTipoGasto valor={tipoGasto} onCambio={setTipoGasto} />}
          {tipo === 'gasto' && (
            <div className="bloque-parte">
              <label className="casilla">
                <input type="checkbox" checked={dividido} onChange={(e) => setDividido(e.target.checked)} />
                Pagué de más y me devuelven parte
              </label>
              {dividido && totalCentimos > 0 && (
                <div className="habituales dividir" role="group" aria-label="Dividir a partes iguales">
                  <span aria-hidden="true">Entre</span>
                  {[2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`Entre ${n}`}
                      aria-pressed={parteCentimos === parteEntre(totalCentimos, n)}
                      onClick={() => setMiParte(centimosATexto(parteEntre(totalCentimos, n)))}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
              {dividido && (
                <label className="campo">
                  Mi parte en euros
                  <input
                    aria-invalid={parteMayor}
                    inputMode="decimal"
                    enterKeyHint="done"
                    onKeyDown={cerrarConEnter}
                    placeholder="0,00"
                    autoComplete="off"
                    value={miParte}
                    onChange={(e) => setMiParte(e.target.value)}
                  />
                  {parteMayor ? (
                    <span className="ayuda ayuda-error">Tu parte no puede ser mayor que lo que pagaste.</span>
                  ) : (
                    parteCentimos !== null && (
                      <span className="ayuda">
                        Te devuelven {formatearEuros(totalCentimos - parteCentimos)}. Solo cuenta tu parte:
                        cuando te lo devuelvan, no lo apuntes como ingreso.
                      </span>
                    )
                  )}
                </label>
              )}
            </div>
          )}
          <button type="button" className="boton boton-principal" onClick={() => setHoja(null)}>
            Listo
          </button>
        </div>
      </Hoja>
    </div>
  );
}
