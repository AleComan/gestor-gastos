import { type FormEvent, useCallback, useEffect, useState } from 'react';
import {
  borrarRecurrente,
  cargarRecurrentes,
  crearRecurrente,
  generarRecurrentes,
  pausarRecurrente,
} from '../lib/api';
import { hoy } from '../lib/fechas';
import { formatearEuros, parsearImporte } from '../lib/importes';
import type { Categoria, Recurrente, Tipo } from '../lib/tipos';
import { BotonBorrar } from './BotonBorrar';

interface Props {
  categorias: Categoria[];
  onCambio: () => void;
}

export function Recurrentes({ categorias, onCambio }: Props) {
  const [reglas, setReglas] = useState<Recurrente[]>([]);
  const [tipo, setTipo] = useState<Tipo>('gasto');
  const [categoriaId, setCategoriaId] = useState('');
  const [importe, setImporte] = useState('');
  const [fecha, setFecha] = useState(hoy());
  const [descripcion, setDescripcion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const recargar = useCallback(async () => {
    try {
      setReglas(await cargarRecurrentes());
    } catch (e) {
      setError(`No se pudieron cargar los recurrentes: ${(e as Error).message}`);
    }
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  const porId = new Map(categorias.map((c) => [c.id, c]));
  const delTipo = categorias.filter((c) => c.tipo === tipo);

  async function anadir(e: FormEvent) {
    e.preventDefault();
    const centimos = parsearImporte(importe);
    if (!centimos) return setError('Escribe un importe válido, por ejemplo 650.');
    if (!categoriaId) return setError('Elige una categoría.');

    setEnviando(true);
    setError(null);
    try {
      await crearRecurrente({
        tipo,
        categoria_id: categoriaId,
        importe_centimos: centimos,
        descripcion: descripcion.trim() || null,
        dia_del_mes: Number(fecha.slice(8, 10)),
        proxima: fecha,
      });
      setImporte('');
      setDescripcion('');
      setCategoriaId('');
      setFecha(hoy());
      // Si la primera fecha ya ha pasado, se crea ahora.
      await generarRecurrentes();
      await recargar();
      onCambio();
    } catch (err) {
      setError(`No se ha guardado: ${(err as Error).message}`);
    } finally {
      setEnviando(false);
    }
  }

  async function alternar(r: Recurrente) {
    setError(null);
    try {
      await pausarRecurrente(r.id, !r.activa);
      // Al reanudar, lo vencido durante la pausa se crea ahora.
      if (!r.activa) await generarRecurrentes();
      await recargar();
      onCambio();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function quitar(r: Recurrente) {
    setError(null);
    try {
      await borrarRecurrente(r.id);
      await recargar();
      onCambio();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <section className="tarjeta">
      <h2>Recurrentes</h2>
      <p className="ayuda">
        Se apuntan solos cada mes, el día que elijas. Si el mes es más corto, se usa su último día. Al borrar
        una regla, los movimientos ya creados se quedan.
      </p>
      {error && (
        <p className="aviso aviso-error" role="alert">
          {error}
        </p>
      )}

      <ul className="lista">
        {reglas.map((r) => {
          const categoria = porId.get(r.categoria_id);
          return (
            <li key={r.id} className="fila-categoria">
              <span>
                <span aria-hidden="true">{categoria?.icono}</span> {r.descripcion || categoria?.nombre} ·{' '}
                {r.tipo === 'gasto' ? '−' : '+'}
                {formatearEuros(r.importe_centimos)} · día {r.dia_del_mes}
                {r.activa ? '' : ' (en pausa)'}
              </span>
              <span>
                <button className="enlace" onClick={() => alternar(r)}>
                  {r.activa ? 'Pausar' : 'Reanudar'}
                </button>
                <BotonBorrar
                  className="enlace"
                  titulo={`¿Borrar "${r.descripcion || categoria?.nombre || 'este recurrente'}"?`}
                  detalle="Los movimientos ya creados se quedan."
                  onConfirmar={() => quitar(r)}
                />
              </span>
            </li>
          );
        })}
      </ul>
      {reglas.length === 0 && <p className="vacio">Aún no tienes recurrentes.</p>}

      <form className="formulario" onSubmit={anadir}>
        <h3>Nuevo recurrente</h3>
        <label className="campo">
          Tipo
          <select
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value as Tipo);
              setCategoriaId('');
            }}
          >
            <option value="gasto">Gasto</option>
            <option value="ingreso">Ingreso</option>
          </select>
        </label>
        <label className="campo">
          Categoría
          <select required value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
            <option value="" disabled>
              Elige una
            </option>
            {delTipo.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icono} {c.nombre}
              </option>
            ))}
          </select>
        </label>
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
            Primera fecha
            <input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </label>
        </div>
        <label className="campo">
          Nota (opcional)
          <input value={descripcion} maxLength={200} onChange={(e) => setDescripcion(e.target.value)} />
        </label>
        <button className="boton" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Añadir recurrente'}
        </button>
      </form>
    </section>
  );
}
