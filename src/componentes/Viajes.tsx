import { type SyntheticEvent, useCallback, useEffect, useState } from 'react';
import { borrarViaje, cargarMovimientos, cargarViajes, guardarViaje } from '../lib/api';
import { fechaCorta, hoy } from '../lib/fechas';
import { formatearEuros } from '../lib/importes';
import { gastoDeViaje } from '../lib/resumen';
import type { Categoria, Movimiento, Viaje } from '../lib/tipos';
import { BotonBorrar } from './BotonBorrar';
import { Esqueleto, Vacio } from './Estados';
import { FilaMovimiento } from './FilaMovimiento';
import { Hoja } from './Hoja';

/** "3 sep – 8 sep", con el año si no es el actual, y "hoy" si sigue en curso. */
function rango(viaje: Viaje): string {
  const fecha = (f: string) =>
    f.slice(0, 4) === hoy().slice(0, 4) ? fechaCorta(f) : `${fechaCorta(f)} ${f.slice(0, 4)}`;
  return `${fecha(viaje.desde)} – ${viaje.hasta ? fecha(viaje.hasta) : 'hoy'}`;
}

export function Viajes({ categorias }: { categorias: Categoria[] }) {
  const [viajes, setViajes] = useState<Viaje[]>([]);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<Viaje | 'nuevo' | null>(null);

  const recargar = useCallback(async () => {
    try {
      const lista = await cargarViajes();
      // Vienen del más reciente al más antiguo: basta con cargar desde el comienzo del primero.
      const desde = lista.at(-1)?.desde;
      setMovimientos(desde ? await cargarMovimientos(desde) : []);
      setViajes(lista);
      setError(null);
    } catch (e) {
      setError(`No se pudieron cargar los viajes: ${(e as Error).message}`);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return (
    <section className="tarjeta">
      <p className="ayuda">
        Ponle nombre y fechas: lo que gastes esos días, sin contar recurrentes, cuenta como del viaje.
      </p>
      {error && (
        <p className="aviso aviso-error" role="alert">
          {error}
        </p>
      )}
      <ul className="lista lista-filas">
        {viajes.map((v) => {
          const { total, dias } = gastoDeViaje(movimientos, categorias, v, hoy());
          return (
            <li key={v.id}>
              <FilaMovimiento
                icono="avion"
                titulo={v.nombre}
                detalle={`${rango(v)} · ${dias === 1 ? '1 día' : `${dias} días`}`}
                tipo="gasto"
                centimos={total}
                onClick={() => setAbierto(v)}
              />
            </li>
          );
        })}
      </ul>
      {viajes.length === 0 &&
        !error &&
        (cargando ? <Esqueleto filas={2} /> : <Vacio>Aún no tienes viajes.</Vacio>)}

      <button className="boton boton-anadir" onClick={() => setAbierto('nuevo')}>
        + Nuevo viaje
      </button>

      {abierto && (
        <FormularioViaje
          inicial={abierto === 'nuevo' ? undefined : abierto}
          movimientos={movimientos}
          categorias={categorias}
          onCerrar={() => setAbierto(null)}
          onGuardado={recargar}
        />
      )}
    </section>
  );
}

function FormularioViaje({
  inicial,
  movimientos,
  categorias,
  onCerrar,
  onGuardado,
}: {
  inicial?: Viaje;
  movimientos: Movimiento[];
  categorias: Categoria[];
  onCerrar: () => void;
  onGuardado: () => Promise<void>;
}) {
  // La hoja baja primero; `onCerrar` llega cuando ha terminado.
  const [visible, setVisible] = useState(true);
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [desde, setDesde] = useState(inicial?.desde ?? hoy());
  const [hasta, setHasta] = useState(inicial?.hasta ?? '');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const gasto = inicial ? gastoDeViaje(movimientos, categorias, inicial, hoy()) : null;

  async function hacer(accion: () => Promise<void>) {
    setEnviando(true);
    setError(null);
    try {
      await accion();
      await onGuardado();
      setVisible(false);
    } catch (err) {
      setError((err as Error).message);
      setEnviando(false);
    }
  }

  function guardar(e: SyntheticEvent) {
    e.preventDefault();
    const limpio = nombre.trim();
    if (!limpio) return setError('Escribe un nombre.');
    if (hasta && hasta < desde) return setError('La vuelta no puede ser antes de la ida.');
    hacer(() => guardarViaje({ nombre: limpio, desde, hasta: hasta || null }, inicial?.id));
  }

  return (
    <Hoja titulo={inicial ? inicial.nombre : 'Nuevo viaje'} abierta={visible} onCerrar={onCerrar}>
      <form className="formulario" onSubmit={guardar}>
        {gasto && (
          <div className="viaje-resumen">
            <p className="lectura">
              Has gastado <strong data-tipo="gasto">{formatearEuros(gasto.total)}</strong>
              {gasto.total > 0 && <>, unos {formatearEuros(Math.round(gasto.total / gasto.dias))} al día</>}.
            </p>
            {gasto.porCategoria.length > 0 && (
              <ul className="lista lista-filas">
                {gasto.porCategoria.map(({ categoria, total }) => (
                  <li key={categoria.id} className="viaje-categoria">
                    <span>{categoria.nombre}</span>
                    <span>{formatearEuros(total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <label className="campo">
          Nombre
          <input
            required
            maxLength={60}
            placeholder="Lisboa"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </label>
        <div className="fila-campos">
          <label className="campo">
            Ida
            <input type="date" required value={desde} onChange={(e) => setDesde(e.target.value)} />
          </label>
          <label className="campo">
            Vuelta (opcional)
            <input type="date" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} />
          </label>
        </div>
        <p className="ayuda">Sin vuelta, el viaje sigue en curso y cuenta hasta hoy.</p>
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
          <BotonBorrar
            className="boton boton-peligro"
            disabled={enviando}
            titulo={`¿Borrar el viaje «${inicial.nombre}»?`}
            detalle="Solo se borra el viaje: sus gastos se quedan donde estaban."
            onConfirmar={() => hacer(() => borrarViaje(inicial.id))}
          />
        )}
      </form>
    </Hoja>
  );
}
