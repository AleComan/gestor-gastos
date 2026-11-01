import { type FormEvent, useEffect, useRef, useState } from 'react';
import { borrarMovimiento, guardarMovimiento } from '../lib/api';
import { hoy } from '../lib/fechas';
import { centimosATexto, formatearEuros, parsearImporte } from '../lib/importes';
import type { Categoria, Movimiento, Subcategoria, Tipo, TipoGasto } from '../lib/tipos';
import { BotonBorrar } from './BotonBorrar';
import { SelectorTipoGasto } from './SelectorTipoGasto';

const DURACION_AVISO_MS = 3000;

interface Props {
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  cargando?: boolean;
  /** Si está en pantalla: el formulario de apuntar sigue montado para no perder lo escrito. */
  activo?: boolean;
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
  activo = true,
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
  const [guardado, setGuardado] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const refImporte = useRef<HTMLInputElement>(null);
  const refDia = useRef(dia);

  useEffect(() => {
    if (activo && !inicial) refImporte.current?.focus();
  }, [activo, inicial]);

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
  const totalCentimos = parsearImporte(total);
  const parteCentimos = parsearImporte(miParte);
  const devuelven =
    totalCentimos !== null && parteCentimos !== null && parteCentimos <= totalCentimos
      ? totalCentimos - parteCentimos
      : null;

  function limpiarAvisos() {
    setError(null);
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

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setGuardado(null);

    if (!totalCentimos) return setError('Escribe un importe válido, por ejemplo 12,50.');
    if (!categoriaId) return setError('Elige una categoría.');

    let importe = totalCentimos;
    let pagado: number | null = null;
    if (dividido) {
      if (parteCentimos === null) return setError('Escribe cuánto es tu parte, por ejemplo 15.');
      if (parteCentimos > totalCentimos) return setError('Tu parte no puede ser mayor que lo que pagaste.');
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
        refImporte.current?.focus();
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

  return (
    <form className="formulario" onSubmit={enviar} onChange={limpiarAvisos}>
      {inicial && <h1>Editar movimiento</h1>}

      <div className="segmentado" role="group" aria-label="Tipo de movimiento">
        {(['gasto', 'ingreso'] as const).map((t) => (
          <button key={t} type="button" aria-pressed={tipo === t} onClick={() => cambiarTipo(t)}>
            {t === 'gasto' ? 'Gasto' : 'Ingreso'}
          </button>
        ))}
      </div>

      <label className="campo-importe" data-tipo={tipo}>
        <span className="oculto">{dividido ? 'Lo que pagaste' : 'Importe'} en euros</span>
        <input
          ref={refImporte}
          inputMode="decimal"
          placeholder="0,00"
          autoComplete="off"
          value={total}
          onChange={(e) => setTotal(e.target.value)}
        />
        <span aria-hidden="true">€</span>
      </label>

      <fieldset className="categorias">
        <legend className="oculto">Categoría</legend>
        {delTipo.map((c) => (
          <button
            key={c.id}
            type="button"
            className="categoria"
            aria-pressed={categoriaId === c.id}
            onClick={() => {
              if (c.id !== categoriaId) setSubcategoriaId('');
              setCategoriaId(c.id);
              limpiarAvisos();
            }}
          >
            <span className="categoria-icono" aria-hidden="true">
              {c.icono}
            </span>
            {c.nombre}
          </button>
        ))}
        {delTipo.length === 0 && !cargando && (
          <p className="vacio categorias-vacio">
            No hay categorías de este tipo. Puedes crearlas en Ajustes.
          </p>
        )}
        {categorias.length === 0 &&
          cargando &&
          Array.from({ length: 9 }, (_, i) => <span key={i} className="categoria categoria-cargando" />)}
      </fieldset>

      {subsDeCategoria.length > 0 && (
        <fieldset className="categorias subcategorias">
          <legend className="oculto">Subcategoría (opcional)</legend>
          {subsDeCategoria.map((s) => (
            <button
              key={s.id}
              type="button"
              className="categoria"
              aria-pressed={subcategoriaId === s.id}
              onClick={() => {
                setSubcategoriaId(subcategoriaId === s.id ? '' : s.id);
                limpiarAvisos();
              }}
            >
              {s.nombre}
            </button>
          ))}
        </fieldset>
      )}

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
                inputMode="decimal"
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

      <div className="fila-campos">
        <label className="campo">
          Fecha
          <input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
        <label className="campo">
          Nota (opcional)
          <input value={descripcion} maxLength={200} onChange={(e) => setDescripcion(e.target.value)} />
        </label>
      </div>

      {error && (
        <p className="aviso aviso-error" role="alert">
          {error}
        </p>
      )}
      {guardado && (
        <p className="aviso aviso-ok aviso-flotante" role="status">
          ✓ Guardado: {guardado}
        </p>
      )}

      <button className="boton boton-principal" disabled={enviando}>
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
