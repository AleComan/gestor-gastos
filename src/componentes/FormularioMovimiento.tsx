import { type SyntheticEvent, type KeyboardEvent, type MouseEvent, useEffect, useRef, useState } from 'react';
import { borrarMovimiento, guardarMovimiento } from '../lib/api';
import { diaAnterior, hoy } from '../lib/fechas';
import { centimosATexto, formatearEuros, parsearImporte } from '../lib/importes';
import { categoriasFrecuentes } from '../lib/resumen';
import {
  type Categoria,
  type Movimiento,
  type Subcategoria,
  type Tipo,
  type TipoGasto,
  TIPOS_GASTO,
  tipoGastoAlElegir,
} from '../lib/tipos';
import { BotonBorrar } from './BotonBorrar';
import { SelectorTipoGasto } from './SelectorTipoGasto';

const DURACION_AVISO_MS = 3000;

interface Props {
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  cargando?: boolean;
  /** Los ya cargados: de ellos salen las categorías más usadas. */
  movimientos?: Movimiento[];
  /** Fecha de hoy, que cambia si la app sigue abierta de un día para otro. */
  dia?: string;
  inicial?: Movimiento;
  onGuardado: () => void;
  onCancelar?: () => void;
}

export function FormularioMovimiento({
  categorias,
  subcategorias,
  cargando = false,
  movimientos = [],
  dia,
  inicial,
  onGuardado,
  onCancelar,
}: Props) {
  const [tipo, setTipo] = useState<Tipo>(inicial?.tipo ?? 'gasto');
  const [total, setTotal] = useState(() =>
    inicial ? centimosATexto(inicial.pagado_centimos ?? inicial.importe_centimos) : '',
  );
  const [dividido, setDividido] = useState(inicial?.pagado_centimos != null);
  const [miParte, setMiParte] = useState(() =>
    inicial?.pagado_centimos != null ? centimosATexto(inicial.importe_centimos) : '',
  );
  const [categoriaId, setCategoriaId] = useState(inicial?.categoria_id ?? '');
  const [subcategoriaId, setSubcategoriaId] = useState(inicial?.subcategoria_id ?? '');
  const [tipoGasto, setTipoGasto] = useState<TipoGasto | null>(inicial?.tipo_gasto ?? null);
  const [fecha, setFecha] = useState(inicial?.fecha ?? hoy());
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [error, setError] = useState<string | null>(null);
  const [invalido, setInvalido] = useState<'importe' | 'categoria' | 'parte' | null>(null);
  const [guardado, setGuardado] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const refImporte = useRef<HTMLInputElement>(null);
  const refParte = useRef<HTMLInputElement>(null);
  const refCategoria = useRef<HTMLSelectElement>(null);
  const refDia = useRef(dia);
  // Se abre solo si ya hay algo escrito; después manda lo que haga el usuario.
  const detallesAbiertos = useRef(Boolean(inicial?.tipo_gasto || inicial?.descripcion)).current;

  // Si la fecha seguía en "hoy" y ha cambiado el día, pasa al nuevo; si la elegiste a mano, se respeta.
  useEffect(() => {
    if (!inicial && dia) setFecha((actual) => (actual === refDia.current ? dia : actual));
    refDia.current = dia;
  }, [dia, inicial]);

  useEffect(() => {
    if (!guardado) return;
    const temporizador = setTimeout(() => setGuardado(null), DURACION_AVISO_MS);
    return () => clearTimeout(temporizador);
  }, [guardado]);

  const delTipo = categorias.filter((c) => c.tipo === tipo);
  const subsDeCategoria = subcategorias.filter((s) => s.categoria_id === categoriaId);
  const frecuentes = inicial
    ? []
    : categoriasFrecuentes(movimientos, tipo).flatMap((id) => delTipo.find((c) => c.id === id) ?? []);
  const hoyEs = dia ?? hoy();
  const totalCentimos = parsearImporte(total);
  const parteCentimos = parsearImporte(miParte);
  const devuelven =
    totalCentimos !== null && parteCentimos !== null && parteCentimos <= totalCentimos
      ? totalCentimos - parteCentimos
      : null;

  /** El aviso y el foco van al campo que falla: con el teclado abierto, un mensaje al final no se ve. */
  function fallo(mensaje: string, campo: 'importe' | 'categoria' | 'parte') {
    setError(mensaje);
    setInvalido(campo);
    if (campo === 'importe') refImporte.current?.focus();
    else if (campo === 'parte') refParte.current?.focus();
    else {
      refCategoria.current?.focus();
      refCategoria.current?.scrollIntoView({ block: 'center' });
    }
  }

  function elegirCategoria(id: string) {
    if (id !== categoriaId) {
      setSubcategoriaId('');
      if (!inicial && tipo === 'gasto') {
        const defecto = (x: string) => categorias.find((c) => c.id === x)?.tipo_gasto_defecto ?? null;
        setTipoGasto(tipoGastoAlElegir(tipoGasto, defecto(categoriaId), defecto(id)));
      }
    }
    setCategoriaId(id);
    limpiarAvisos();
  }

  /** Con el teclado abierto no se ven los campos de abajo: al tocar un botón se cierra. */
  function cerrarTeclado(e: MouseEvent<HTMLFormElement>) {
    const activo = document.activeElement;
    if ((e.target as HTMLElement).closest('button') && activo instanceof HTMLInputElement) activo.blur();
  }

  /** Intro en un importe cierra el teclado en vez de enviar un formulario aún incompleto. */
  function cerrarConEnter(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    e.currentTarget.blur();
  }

  function limpiarAvisos() {
    setError(null);
    setInvalido(null);
    setGuardado(null);
  }

  function cambiarTipo(nuevo: Tipo) {
    setTipo(nuevo);
    setCategoriaId('');
    setSubcategoriaId('');
    limpiarAvisos();
    if (nuevo === 'ingreso') {
      setDividido(false);
      setTipoGasto(null);
    }
  }

  async function enviar(e: SyntheticEvent) {
    e.preventDefault();
    setGuardado(null);

    if (!totalCentimos) return fallo('Escribe un importe válido, por ejemplo 12,50.', 'importe');
    if (!categoriaId) {
      return fallo(
        delTipo.length === 0 ? 'No hay categorías de este tipo. Créalas en Ajustes.' : 'Elige una categoría.',
        'categoria',
      );
    }

    let importe = totalCentimos;
    let pagado: number | null = null;
    if (dividido) {
      if (parteCentimos === null) return fallo('Escribe cuánto es tu parte, por ejemplo 15.', 'parte');
      if (parteCentimos > totalCentimos)
        return fallo('Tu parte no puede ser mayor que lo que pagaste.', 'parte');
      if (parteCentimos < totalCentimos) {
        importe = parteCentimos;
        pagado = totalCentimos;
      }
    }

    setEnviando(true);
    setError(null);
    try {
      await guardarMovimiento(
        {
          tipo,
          categoria_id: categoriaId,
          importe_centimos: importe,
          pagado_centimos: pagado,
          fecha,
          descripcion: descripcion.trim() || null,
          tipo_gasto: tipo === 'gasto' ? tipoGasto : null,
          subcategoria_id: subcategoriaId || null,
        },
        inicial?.id,
      );
      if (!inicial) {
        setTotal('');
        setMiParte('');
        setDividido(false);
        setCategoriaId('');
        setSubcategoriaId('');
        setDescripcion('');
        setTipoGasto(null);
        setFecha(hoy());
        const signo = tipo === 'gasto' ? '−' : '+';
        const nombre = categorias.find((c) => c.id === categoriaId)?.nombre;
        setGuardado(`${signo}${formatearEuros(importe)} en ${nombre}`);
      }
      onGuardado();
    } catch (err) {
      setError(`No se ha guardado: ${(err as Error).message}`);
    } finally {
      setEnviando(false);
    }
  }

  async function borrar() {
    if (!inicial) return;
    setEnviando(true);
    try {
      await borrarMovimiento(inicial.id);
      onGuardado();
    } catch (err) {
      setError(`No se ha borrado: ${(err as Error).message}`);
      setEnviando(false);
    }
  }

  const resumenDetalles = [
    tipo === 'gasto' && TIPOS_GASTO.find((t) => t.valor === tipoGasto)?.etiqueta,
    descripcion.trim() && 'nota',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <form className="formulario" onSubmit={enviar} onChange={limpiarAvisos} onClick={cerrarTeclado}>
      {inicial && <h1>Editar movimiento</h1>}

      <div className="segmentado" role="group" aria-label="Tipo de movimiento">
        {(['gasto', 'ingreso'] as const).map((t) => (
          <button key={t} type="button" aria-pressed={tipo === t} onClick={() => cambiarTipo(t)}>
            {t === 'gasto' ? 'Gasto' : 'Ingreso'}
          </button>
        ))}
      </div>

      {dividido && <p className="etiqueta-importe">Lo que pagaste</p>}
      <label className="campo-importe" data-tipo={tipo}>
        <span className="oculto">{dividido ? 'Lo que pagaste' : 'Importe'} en euros</span>
        <input
          ref={refImporte}
          aria-invalid={invalido === 'importe'}
          inputMode="decimal"
          enterKeyHint="done"
          onKeyDown={cerrarConEnter}
          placeholder="0,00"
          autoComplete="off"
          value={total}
          onChange={(e) => setTotal(e.target.value)}
        />
        <span aria-hidden="true">€</span>
      </label>

      {frecuentes.length > 0 && (
        <div className="frecuentes" role="group" aria-label="Categorías frecuentes">
          {frecuentes.map((c) => (
            <button
              key={c.id}
              type="button"
              className="chip-categoria"
              aria-pressed={categoriaId === c.id}
              onClick={() => elegirCategoria(c.id)}
            >
              <span aria-hidden="true">{c.icono}</span>
              {c.nombre}
            </button>
          ))}
        </div>
      )}

      <label className="campo">
        Categoría
        <select
          ref={refCategoria}
          aria-invalid={invalido === 'categoria'}
          disabled={delTipo.length === 0}
          value={categoriaId}
          onChange={(e) => elegirCategoria(e.target.value)}
        >
          <option value="" disabled hidden>
            {delTipo.length > 0
              ? 'Elige una categoría'
              : cargando
                ? 'Cargando…'
                : 'No hay categorías: créalas en Ajustes'}
          </option>
          {delTipo.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icono} {c.nombre}
            </option>
          ))}
        </select>
      </label>

      {tipo === 'gasto' && (
        <label className="campo">
          Subcategoría (opcional)
          <select
            // Al cambiar de lista se monta de nuevo para que la animación de rellenarse vuelva a sonar.
            key={subsDeCategoria.length > 0 ? categoriaId : 'sin-lista'}
            className="selector-dependiente"
            disabled={subsDeCategoria.length === 0}
            value={subcategoriaId}
            onChange={(e) => setSubcategoriaId(e.target.value)}
          >
            <option value="">
              {subsDeCategoria.length > 0
                ? 'Sin subcategoría'
                : categoriaId
                  ? 'Esta categoría no tiene'
                  : 'Elige antes una categoría'}
            </option>
            {subsDeCategoria.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </label>
      )}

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
                ref={refParte}
                aria-invalid={invalido === 'parte'}
                inputMode="decimal"
                enterKeyHint="done"
                onKeyDown={cerrarConEnter}
                placeholder="0,00"
                autoComplete="off"
                value={miParte}
                onChange={(e) => setMiParte(e.target.value)}
              />
              {devuelven !== null && miParte.trim() !== '' && (
                <span className="ayuda">Te devuelven {formatearEuros(devuelven)}. Solo cuenta tu parte.</span>
              )}
            </label>
          )}
        </div>
      )}

      <div className="fila-fecha">
        <label className="campo">
          Fecha
          <input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
        {[
          ['Hoy', hoyEs],
          ['Ayer', diaAnterior(hoyEs)],
        ].map(([texto, valor]) => (
          <button
            key={texto}
            type="button"
            className="boton boton-chip"
            aria-pressed={fecha === valor}
            onClick={() => setFecha(valor)}
          >
            {texto}
          </button>
        ))}
      </div>

      <details className="mas-detalles" open={detallesAbiertos}>
        <summary>
          Más detalles
          {resumenDetalles && <span className="ayuda"> · {resumenDetalles}</span>}
        </summary>
        {tipo === 'gasto' && <SelectorTipoGasto valor={tipoGasto} onCambio={setTipoGasto} />}
        <label className="campo">
          Nota (opcional)
          <input value={descripcion} maxLength={200} onChange={(e) => setDescripcion(e.target.value)} />
        </label>
      </details>

      {error && (
        <p className={inicial ? 'aviso aviso-error' : 'aviso aviso-error aviso-fijo'} role="alert">
          {error}
        </p>
      )}
      {guardado && (
        <p className="aviso aviso-ok aviso-flotante" role="status">
          ✓ Guardado: {guardado}
        </p>
      )}

      <button
        className={inicial ? 'boton boton-principal' : 'boton boton-principal boton-fijo'}
        disabled={enviando}
      >
        {enviando ? 'Guardando…' : inicial ? 'Guardar cambios' : 'Guardar'}
      </button>

      {inicial && (
        <div className="fila-botones">
          <button type="button" className="boton" onClick={onCancelar}>
            Cancelar
          </button>
          <BotonBorrar
            className="boton boton-peligro"
            disabled={enviando}
            titulo="¿Borrar este movimiento?"
            detalle="No se puede deshacer."
            onConfirmar={borrar}
          />
        </div>
      )}
    </form>
  );
}
