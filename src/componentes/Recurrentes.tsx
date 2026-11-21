import { type SyntheticEvent, useCallback, useEffect, useState } from 'react';
import {
  actualizarRecurrente,
  borrarRecurrente,
  cargarRecurrentes,
  crearRecurrente,
  generarRecurrentes,
  pausarRecurrente,
} from '../lib/api';
import { fechaCorta, hoy } from '../lib/fechas';
import { centimosATexto, parsearImporte } from '../lib/importes';
import { diaTrasEditar, sugerirRecurrentes } from '../lib/recurrentes';
import type {
  Categoria,
  DatosRecurrente,
  Movimiento,
  Recurrente,
  Subcategoria,
  Tipo,
  TipoGasto,
} from '../lib/tipos';
import { BotonBorrar } from './BotonBorrar';
import { Esqueleto, Vacio } from './Estados';
import { FilaMovimiento } from './FilaMovimiento';
import { Hoja } from './Hoja';
import { SelectorTipoGasto } from './SelectorTipoGasto';

interface Props {
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  /** Los últimos meses: de ellos salen las propuestas de recurrentes. */
  movimientos: Movimiento[];
  onCambio: () => void;
}

export function Recurrentes({ categorias, subcategorias, movimientos, onCambio }: Props) {
  const [reglas, setReglas] = useState<Recurrente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [abierta, setAbierta] = useState<Recurrente | 'nueva' | null>(null);
  const [propuesta, setPropuesta] = useState<DatosRecurrente | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    try {
      setReglas(await cargarRecurrentes());
      setError(null);
    } catch (e) {
      setError(`No se pudieron cargar los recurrentes: ${(e as Error).message}`);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  const porId = new Map(categorias.map((c) => [c.id, c]));
  const nombresSub = new Map(subcategorias.map((s) => [s.id, s.nombre]));
  // Sin las reglas cargadas propondría alguna que ya existe.
  const propuestas = cargando || error ? [] : sugerirRecurrentes(movimientos, reglas, hoy());

  return (
    <section className="tarjeta">
      <p className="ayuda">Se apuntan solos cada mes. Si el mes es más corto, se usa su último día.</p>
      {error && (
        <p className="aviso aviso-error" role="alert">
          {error}
        </p>
      )}

      <ul className="lista lista-filas lista-recurrentes">
        {reglas.map((r) => {
          const categoria = porId.get(r.categoria_id);
          const titulo = r.descripcion || categoria?.nombre;
          return (
            <li key={r.id} data-pausa={!r.activa}>
              <FilaMovimiento
                icono={categoria?.icono}
                titulo={titulo}
                detalle={[
                  nombresSub.get(r.subcategoria_id ?? ''),
                  r.activa
                    ? `Día ${r.dia_del_mes} · próximo ${fechaCorta(r.proxima)}`
                    : `En pausa · día ${r.dia_del_mes}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                tipo={r.tipo}
                centimos={r.importe_centimos}
                onClick={() => setAbierta(r)}
              />
            </li>
          );
        })}
      </ul>
      {/* Si no se han podido cargar, el error ya lo cuenta: decir que no hay ninguno sería falso. */}
      {reglas.length === 0 &&
        !error &&
        (cargando ? <Esqueleto filas={2} /> : <Vacio>Aún no tienes recurrentes.</Vacio>)}

      <button className="boton boton-anadir" onClick={() => setAbierta('nueva')}>
        + Nuevo recurrente
      </button>

      {propuestas.length > 0 && (
        <div className="propuestas">
          <h3>Parece que se repiten cada mes</h3>
          <p className="ayuda">
            Los has apuntado a mano los tres últimos meses, más o menos el mismo día. Tócalos para que se
            apunten solos.
          </p>
          <ul className="lista lista-filas">
            {propuestas.map((p) => {
              const categoria = porId.get(p.categoria_id);
              return (
                <li key={`${p.tipo}-${p.categoria_id}-${p.importe_centimos}`}>
                  <FilaMovimiento
                    icono={categoria?.icono}
                    titulo={p.descripcion || categoria?.nombre}
                    detalle={`Hacia el día ${p.dia_del_mes} · empezaría el ${fechaCorta(p.proxima)}`}
                    tipo={p.tipo}
                    centimos={p.importe_centimos}
                    onClick={() => setPropuesta(p)}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {(abierta || propuesta) && (
        <FormularioRecurrente
          categorias={categorias}
          subcategorias={subcategorias}
          inicial={abierta === 'nueva' || !abierta ? undefined : abierta}
          propuesta={propuesta ?? undefined}
          onCerrar={() => {
            setAbierta(null);
            setPropuesta(null);
          }}
          onGuardado={async () => {
            await recargar();
            onCambio();
          }}
        />
      )}
    </section>
  );
}

interface PropsFormulario {
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  inicial?: Recurrente;
  /** Una regla nueva ya rellena con lo que se repite cada mes. */
  propuesta?: DatosRecurrente;
  onCerrar: () => void;
  onGuardado: () => Promise<void>;
}

function FormularioRecurrente({
  categorias,
  subcategorias,
  inicial,
  propuesta,
  onCerrar,
  onGuardado,
}: PropsFormulario) {
  const base = inicial ?? propuesta;
  const [tipo, setTipo] = useState<Tipo>(base?.tipo ?? 'gasto');
  const [categoriaId, setCategoriaId] = useState(base?.categoria_id ?? '');
  const [subcategoriaId, setSubcategoriaId] = useState(base?.subcategoria_id ?? '');
  const [importe, setImporte] = useState(base ? centimosATexto(base.importe_centimos) : '');
  const [fecha, setFecha] = useState(base?.proxima ?? hoy());
  const [descripcion, setDescripcion] = useState(base?.descripcion ?? '');
  const [tipoGasto, setTipoGasto] = useState<TipoGasto | null>(base?.tipo_gasto ?? null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Al guardar o cancelar la hoja baja primero; `onCerrar` llega cuando ha terminado.
  const [visible, setVisible] = useState(true);

  const delTipo = categorias.filter((c) => c.tipo === tipo);
  const deLaCategoria = subcategorias.filter((s) => s.categoria_id === categoriaId);

  /** Ejecuta una acción sobre la regla; si falla, deja la ventana abierta con el error. */
  async function ejecutar(accion: () => Promise<void>, prefijo = '') {
    setEnviando(true);
    setError(null);
    try {
      await accion();
      await onGuardado();
      setVisible(false);
    } catch (err) {
      setError(`${prefijo}${(err as Error).message}`);
      setEnviando(false);
    }
  }

  function guardar(e: SyntheticEvent) {
    e.preventDefault();
    const centimos = parsearImporte(importe);
    if (!centimos) return setError('Escribe un importe válido, por ejemplo 650.');
    if (!categoriaId) return setError('Elige una categoría.');
    // Con una fecha pasada se crearía otro movimiento en un mes que ya tiene el suyo.
    if (inicial && fecha !== inicial.proxima && fecha < hoy()) {
      return setError('La próxima fecha no puede ser anterior a hoy.');
    }

    const datos = {
      tipo,
      categoria_id: categoriaId,
      importe_centimos: centimos,
      descripcion: descripcion.trim() || null,
      tipo_gasto: tipo === 'gasto' ? tipoGasto : null,
      subcategoria_id: subcategoriaId || null,
      // Una propuesta del día 31 puede empezar un 30 de noviembre y debe seguir siendo del 31.
      dia_del_mes: base ? diaTrasEditar(base, fecha) : Number(fecha.slice(8, 10)),
      proxima: fecha,
    };
    ejecutar(async () => {
      if (inicial) await actualizarRecurrente(inicial.id, datos);
      else await crearRecurrente(datos);
      // Si la fecha ya ha llegado, se crea ahora.
      await generarRecurrentes();
    }, 'No se ha guardado: ');
  }

  function alternar() {
    if (!inicial) return;
    ejecutar(async () => {
      await pausarRecurrente(inicial.id, !inicial.activa);
      // Al reanudar, lo vencido durante la pausa se crea ahora.
      if (!inicial.activa) await generarRecurrentes();
    });
  }

  return (
    <Hoja titulo={inicial ? 'Editar recurrente' : 'Nuevo recurrente'} abierta={visible} onCerrar={onCerrar}>
      <form className="formulario" onSubmit={guardar}>
        <div className="segmentado" role="group" aria-label="Tipo de movimiento">
          {(['gasto', 'ingreso'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tipo === t}
              onClick={() => {
                if (t !== tipo) {
                  setCategoriaId('');
                  setSubcategoriaId('');
                }
                setTipo(t);
              }}
            >
              {t === 'gasto' ? 'Gasto' : 'Ingreso'}
            </button>
          ))}
        </div>
        {tipo === 'gasto' && <SelectorTipoGasto valor={tipoGasto} onCambio={setTipoGasto} />}
        <label className="campo">
          Categoría
          <select
            required
            value={categoriaId}
            onChange={(e) => {
              setCategoriaId(e.target.value);
              // La subcategoría es de una categoría concreta: al cambiarla ya no vale.
              setSubcategoriaId('');
            }}
          >
            <option value="" disabled>
              Elige una
            </option>
            {delTipo.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </label>
        {deLaCategoria.length > 0 && (
          <label className="campo">
            Subcategoría (opcional)
            <select value={subcategoriaId} onChange={(e) => setSubcategoriaId(e.target.value)}>
              <option value="">Ninguna</option>
              {deLaCategoria.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="fila-campos">
          <label className="campo">
            Importe (€)
            <input
              inputMode="decimal"
              placeholder="0,00"
              autoComplete="off"
              value={importe}
              onChange={(e) => setImporte(e.target.value)}
            />
          </label>
          <label className="campo">
            {inicial ? 'Próxima fecha' : 'Primera fecha'}
            <input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </label>
        </div>
        <label className="campo">
          Nota (opcional)
          <input value={descripcion} maxLength={200} onChange={(e) => setDescripcion(e.target.value)} />
        </label>
        {inicial && (
          <p className="ayuda">
            {inicial.activa
              ? 'Los cambios valen para los próximos meses; lo ya apuntado no cambia.'
              : 'Al reanudar se apuntan también los meses que hayan vencido durante la pausa.'}
          </p>
        )}
        {error && (
          <p className="aviso aviso-error" role="alert">
            {error}
          </p>
        )}
        <div className="fila-botones">
          <button type="button" className="boton" onClick={() => setVisible(false)}>
            Cancelar
          </button>
          <button className="boton boton-principal" disabled={enviando}>
            {enviando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
        {inicial && (
          <div className="fila-botones">
            <button type="button" className="boton" disabled={enviando} onClick={alternar}>
              {inicial.activa ? 'Pausar' : 'Reanudar'}
            </button>
            <BotonBorrar
              className="boton boton-peligro"
              disabled={enviando}
              titulo={`¿Borrar «${inicial.descripcion || 'este recurrente'}»?`}
              detalle="Los movimientos ya creados se quedan."
              onConfirmar={() => ejecutar(() => borrarRecurrente(inicial.id))}
            />
          </div>
        )}
      </form>
    </Hoja>
  );
}
