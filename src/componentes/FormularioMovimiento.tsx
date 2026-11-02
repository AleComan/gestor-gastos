import { type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { diaAnterior, fechaCorta, hoy } from '../lib/fechas';
import {
  centimosATexto,
  formatearEuros,
  importeParaVer,
  parsearImporte,
  primeraTeclaAlEditar,
  teclearImporte,
} from '../lib/importes';
import { describirApunte, guardarRejilla, leerRejilla } from '../lib/cola';
import { huecosRejilla, importesHabituales } from '../lib/resumen';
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
  const [tipo, setTipo] = useState<Tipo>(inicial?.tipo ?? 'gasto');
  const [total, setTotal] = useState(() =>
    inicial ? centimosATexto(inicial.pagado_centimos ?? inicial.importe_centimos) : '',
  );
  // Al editar o tras un importe habitual los decimales están llenos: si la primera cifra se añadiera, se ignoraría.
  const [importeIntacto, setImporteIntacto] = useState(Boolean(inicial));
  const [dividido, setDividido] = useState(inicial?.pagado_centimos != null);
  const [miParte, setMiParte] = useState(() =>
    inicial?.pagado_centimos != null ? centimosATexto(inicial.importe_centimos) : '',
  );
  const [categoriaId, setCategoriaId] = useState(inicial?.categoria_id ?? '');
  const [subcategoriaId, setSubcategoriaId] = useState(inicial?.subcategoria_id ?? '');
  const [tipoGasto, setTipoGasto] = useState<TipoGasto | null>(inicial?.tipo_gasto ?? null);
  const [fecha, setFecha] = useState(inicial?.fecha ?? dia ?? hoy());
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [hoja, setHoja] = useState<'categorias' | 'detalles' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [ultimo, setUltimo] = useState<string | null>(null);
  const [anuncio, setAnuncio] = useState('');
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
        .sort((a, b) => Number(b.id === ultimo) - Number(a.id === ultimo))
        .reverse();
  const gastadoDia = renglones.reduce((s, m) => s + (m.tipo === 'gasto' ? m.importe_centimos : 0), 0);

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
    if (falta || enviando) return;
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
      setUltimo(onApuntar!(datos).id);
      refApuntadoEn.current = Date.now();
      setAnuncio(`Apuntado: ${formatearEuros(importe)} en ${nombreCategoria}`);
      setTotal('');
      setMiParte('');
      setDividido(false);
      setCategoriaId('');
      setSubcategoriaId('');
      setDescripcion('');
      setTipoGasto(null);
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
    try {
      await onDeshacer!(id);
      setAnuncio('Deshecho');
    } catch (err) {
      setError(`No se ha podido deshacer: ${(err as Error).message}`);
    }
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
            {renglones.map((m) => {
              const categoria = porId.get(m.categoria_id);
              const titulo = m.descripcion || categoria?.nombre;
              const detalle = [
                titulo !== categoria?.nombre ? categoria?.nombre : null,
                subcategorias.find((s) => s.id === m.subcategoria_id)?.nombre,
                pendientes.get(m.id),
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <li key={m.id} className="renglon" data-nuevo={m.id === ultimo}>
                  <FilaMovimiento
                    icono={categoria?.icono}
                    titulo={titulo}
                    detalle={detalle}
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
      >
        {dividido && <span className="importe-etiqueta">Lo que pagaste</span>}
        <output aria-label={dividido ? 'Lo que pagaste, en euros' : 'Importe en euros'}>
          {total ? importeParaVer(total) : '0,00'}
        </output>
        <span className="importe-moneda" aria-hidden="true">
          €
        </span>
      </div>

      <div className="categorias" role="group" aria-label="Categoría">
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
              <button
                key={centimos}
                type="button"
                onClick={() => {
                  setTotal(centimosATexto(centimos));
                  setImporteIntacto(true);
                }}
              >
                {formatearEuros(centimos)}
              </button>
            ))}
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
        <button type="button" className="abrir-detalles" onClick={() => setHoja('detalles')}>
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
              setTotal((actual) =>
                importeIntacto ? primeraTeclaAlEditar(actual, tecla) : teclearImporte(actual, tecla),
              );
              setImporteIntacto(false);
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
          disabled={Boolean(falta) || enviando}
          onClick={guardar}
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

      {hoja === 'categorias' && (
        <Hoja titulo="Categoría" onCerrar={() => setHoja(null)}>
          <div className="categorias">{delTipo.map(celda)}</div>
        </Hoja>
      )}

      {hoja === 'detalles' && (
        <Hoja titulo="Detalles" onCerrar={() => setHoja(null)}>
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
                      <span className="ayuda ayuda-error">
                        Tu parte no puede ser mayor que lo que pagaste.
                      </span>
                    ) : (
                      parteCentimos !== null && (
                        <span className="ayuda">
                          Te devuelven {formatearEuros(totalCentimos - parteCentimos)}. Solo cuenta tu parte.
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
      )}
    </div>
  );
}
