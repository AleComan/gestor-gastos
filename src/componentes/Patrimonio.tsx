import { type SyntheticEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  borrarOperacion,
  borrarPosicion,
  cargarMovimientos,
  cargarOperaciones,
  cargarPosiciones,
  guardarOperacion,
  guardarPosicion,
} from '../lib/api';
import { crearId, fusionarCola } from '../lib/cola';
import { fechaCorta, mesCorto, mesDe, nombreMes, sumarMeses } from '../lib/fechas';
import { centimosATexto, formatearEuros, parsearImporte } from '../lib/importes';
import {
  type EstadoPosicion,
  estadoPosicion,
  evolucionPatrimonio,
  fechaValor,
  ordenarOperaciones,
  patrimonio,
} from '../lib/patrimonio';
import { techoEje, textoPorcentaje } from '../lib/resumen';
import type { Movimiento, Operacion, Posicion, TipoOperacion } from '../lib/tipos';
import { BotonBorrar } from './BotonBorrar';
import { AvisoError, Esqueleto, Vacio } from './Estados';
import { Hoja } from './Hoja';

interface Props {
  dia: string;
  cola: (Movimiento & { borrado?: true })[];
  /** Cambia cuando hay datos nuevos en el servidor. */
  version: number;
}

interface Datos {
  posiciones: Posicion[];
  operaciones: Operacion[];
  movimientos: Movimiento[];
}

const NOMBRES: Record<TipoOperacion, string> = {
  inicio: 'Saldo inicial',
  ajuste: 'Ajuste',
  alta: 'Ya la tenías',
  aportar: 'Aportación',
  vender: 'Venta',
  valor: 'Valor actualizado',
};

/** "+150,00 €" o "-20,00 €": en una ganancia el signo importa tanto como la cifra. */
function conSigno(centimos: number): string {
  return `${centimos > 0 ? '+' : ''}${formatearEuros(centimos)}`;
}

function ganancia({ coste, valor }: EstadoPosicion): string {
  const latente = valor - coste;
  if (coste === 0 || latente === 0) return conSigno(latente);
  return `${conSigno(latente)} (${latente > 0 ? '+' : '-'}${textoPorcentaje(Math.abs(latente), coste)})`;
}

export function Patrimonio({ dia, cola, version }: Props) {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [hoja, setHoja] = useState<'inicio' | 'ajuste' | 'nueva' | { posicion: string } | null>(null);

  // Si llegan dos cargas desordenadas, solo vale la última: la otra enseñaría lo de antes de guardar.
  const ultimaCarga = useRef(0);
  // shortcut: sin copia en el móvil, así que sin red no se ve; guardarla si se echa en falta.
  const cargar = useCallback(async () => {
    const esta = ++ultimaCarga.current;
    try {
      const [posiciones, operaciones] = await Promise.all([cargarPosiciones(), cargarOperaciones()]);
      const inicio = operaciones.find((o) => o.tipo === 'inicio');
      const movimientos = inicio ? await cargarMovimientos(inicio.fecha) : [];
      if (esta !== ultimaCarga.current) return;
      setDatos({ posiciones, operaciones, movimientos });
      setFallo(null);
    } catch (e) {
      if (esta !== ultimaCarga.current) return;
      setFallo(`No se pudo cargar el patrimonio: ${(e as Error).message}`);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar, version, intento]);

  const aviso = fallo && <AvisoError onReintentar={() => setIntento(intento + 1)}>{fallo}</AvisoError>;
  if (!datos) {
    return <div className="resumen">{aviso || <Esqueleto />}</div>;
  }

  const { posiciones, operaciones } = datos;
  const movimientos = fusionarCola(datos.movimientos, cola);
  const inicio = operaciones.find((o) => o.tipo === 'inicio');
  const actual = patrimonio(operaciones, movimientos, dia);
  const puntos = evolucionPatrimonio(operaciones, movimientos, dia);
  // Con el ahorro en negativo el total es menor que la columna que se dibuja.
  const techo = techoEje(Math.max(0, ...puntos.map((p) => Math.max(p.ahorro, 0) + Math.max(p.invertido, 0))));
  const ajustes = ordenarOperaciones(operaciones.filter((o) => o.tipo === 'ajuste')).reverse();
  const realizado = [...(actual?.posiciones.values() ?? [])].reduce((s, p) => s + p.realizado, 0);
  const abierta = typeof hoja === 'object' && hoja ? posiciones.find((p) => p.id === hoja.posicion) : null;
  const cerrar = () => setHoja(null);
  const haceUnMes = `${sumarMeses(mesDe(dia), -1)}${dia.slice(7)}`;
  const filas = posiciones.map((p) => {
    const estado = actual?.posiciones.get(p.id) ?? { coste: 0, valor: 0, realizado: 0 };
    const suyas = operaciones.filter((o) => o.posicion_id === p.id);
    const vendida = estado.valor === 0 && estado.coste === 0 && suyas.some((o) => o.tipo === 'vender');
    return { p, estado, suyas, vendida };
  });
  const fila = ({ p, estado, suyas, vendida }: (typeof filas)[number]) => {
    const fecha = fechaValor(suyas);
    return (
      <li key={p.id}>
        <button className="posicion" onClick={() => setHoja({ posicion: p.id })}>
          <span className="posicion-nombre">
            {p.nombre}
            {/* Solo cuando ya no es fiable: al día, la fila queda limpia. */}
            {fecha && !vendida && fecha < haceUnMes && (
              <small>
                Valor del {fechaCorta(fecha)}
                {fecha.slice(0, 4) !== dia.slice(0, 4) && ` ${fecha.slice(0, 4)}`}
              </small>
            )}
          </span>
          <span className="posicion-cifras">
            {formatearEuros(estado.valor)}
            <small data-signo={Math.sign(estado.valor - estado.coste)}>
              {vendida ? 'Vendida' : suyas.length === 0 ? 'Sin apuntes' : ganancia(estado)}
            </small>
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="resumen">
      <h1 className="oculto">Patrimonio</h1>
      {aviso}
      {!inicio || !actual ? (
        <Vacio accion="Poner saldo inicial" onAccion={() => setHoja('inicio')}>
          Di cuánto tienes ahorrado y desde qué día. A partir de ahí se suma lo que entra y se resta lo que
          sale.
        </Vacio>
      ) : (
        <>
          <div>
            <p className="lectura">
              Tienes <strong>{formatearEuros(actual.total)}</strong>:{' '}
              <strong data-tipo="ingreso">{formatearEuros(actual.ahorro)}</strong> de ahorro y{' '}
              <strong>{formatearEuros(actual.invertido)}</strong> en inversiones.
            </p>
            <p className="patrimonio-acciones">
              <button className="enlace" onClick={() => setHoja('ajuste')}>
                Ajustar ahorro
              </button>
              <button className="enlace" onClick={() => setHoja('inicio')}>
                Cambiar saldo inicial
              </button>
            </p>
          </div>

          <section className="tarjeta">
            <h2>Inversiones</h2>
            <ul className="lista lista-filas">{filas.filter((f) => !f.vendida).map(fila)}</ul>
            {filas.some((f) => f.vendida) && (
              <details className="plegable">
                <summary>Vendidas</summary>
                <ul className="lista lista-filas">{filas.filter((f) => f.vendida).map(fila)}</ul>
                {realizado !== 0 && (
                  <p className="ayuda">Ganado o perdido en lo ya vendido: {conSigno(realizado)}.</p>
                )}
              </details>
            )}
            <button className="boton boton-anadir" onClick={() => setHoja('nueva')}>
              + Nueva inversión
            </button>
          </section>

          {puntos.length > 1 && (
            <section className="tarjeta">
              <h2>Evolución</h2>
              <p className="leyenda">
                <span>
                  <i className="muestra muestra-ingresos" /> Ahorro
                </span>
                <span>
                  <i className="muestra muestra-inversion" /> Inversiones
                </span>
              </p>
              <div className="grafico grafico-anual">
                {puntos.map((p) => (
                  <div
                    key={p.mes}
                    className="grafico-grupo"
                    role="img"
                    aria-label={`${nombreMes(p.mes)}: ${formatearEuros(p.total)}`}
                  >
                    <span className="columnas columnas-apiladas">
                      <span
                        className="columna columna-inversion"
                        style={{ height: `${(Math.max(p.invertido, 0) / techo) * 100}%` }}
                      />
                      <span
                        className="columna columna-ingresos"
                        style={{ height: `${(Math.max(p.ahorro, 0) / techo) * 100}%` }}
                      />
                    </span>
                    <span className="grafico-mes">{mesCorto(p.mes).slice(0, 1)}</span>
                  </div>
                ))}
              </div>
              <details className="plegable">
                <summary>Ver como tabla</summary>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Mes</th>
                      <th scope="col">Ahorro</th>
                      <th scope="col">Inversiones</th>
                      <th scope="col">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {puntos.map((p) => (
                      <tr key={p.mes}>
                        <th scope="row">{mesCorto(p.mes)}</th>
                        <td>{formatearEuros(p.ahorro)}</td>
                        <td>{formatearEuros(p.invertido)}</td>
                        <td>{formatearEuros(p.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </section>
          )}

          {ajustes.length > 0 && (
            <section className="tarjeta">
              <h2>Ajustes del ahorro</h2>
              <Historia operaciones={ajustes} onCambio={cargar} />
            </section>
          )}
        </>
      )}

      {hoja === 'inicio' && (
        <FormularioInicio dia={dia} inicio={inicio} onCerrar={cerrar} onGuardado={cargar} />
      )}
      {hoja === 'ajuste' && actual && (
        <FormularioAjuste dia={dia} ahorro={actual.ahorro} onCerrar={cerrar} onGuardado={cargar} />
      )}
      {hoja === 'nueva' && <FormularioNueva dia={dia} onCerrar={cerrar} onGuardado={cargar} />}
      {abierta && actual && (
        <HojaPosicion
          key={abierta.id}
          dia={dia}
          posicion={abierta}
          estado={actual.posiciones.get(abierta.id) ?? { coste: 0, valor: 0, realizado: 0 }}
          operaciones={ordenarOperaciones(operaciones.filter((o) => o.posicion_id === abierta.id))}
          onCerrar={cerrar}
          onCambio={cargar}
        />
      )}
    </div>
  );
}

/** Lo apuntado, para quitar lo que esté mal: se borra y se vuelve a apuntar. */
function Historia({ operaciones, onCambio }: { operaciones: Operacion[]; onCambio: () => Promise<void> }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <ul className="lista lista-filas">
        {operaciones.map((o) => {
          const cifra =
            o.tipo === 'ajuste'
              ? conSigno(o.importe_centimos)
              : formatearEuros(o.tipo === 'valor' ? o.valor_centimos! : o.importe_centimos);
          const texto = `${NOMBRES[o.tipo]} · ${fechaCorta(o.fecha)} ${o.fecha.slice(0, 4)}`;
          return (
            <li key={o.id} className="apunte">
              <span>{texto}</span>
              <span>{cifra}</span>
              <BotonBorrar
                className="enlace"
                ariaLabel={`Borrar ${texto}, ${cifra}`}
                titulo="¿Borrar este apunte?"
                detalle={`${texto}, ${cifra}. El ahorro y las cifras se recalculan.`}
                onConfirmar={() =>
                  borrarOperacion(o.id)
                    .then(onCambio)
                    .catch((e: Error) => setError(`No se ha borrado: ${e.message}`))
                }
              />
            </li>
          );
        })}
      </ul>
      {error && (
        <p className="aviso aviso-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

/** Guardar y cerrar: si falla, la hoja sigue abierta con lo escrito y el motivo. */
function useGuardar(onGuardado: () => Promise<void>) {
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [visible, setVisible] = useState(true);
  async function guardar(accion: () => Promise<void>) {
    setEnviando(true);
    setError(null);
    try {
      await accion();
      await onGuardado();
      setVisible(false);
    } catch (e) {
      setError(`No se ha guardado: ${(e as Error).message}`);
      setEnviando(false);
    }
  }
  return { error, setError, enviando, visible, setVisible, guardar };
}

function Importe({
  etiqueta,
  valor,
  onCambio,
}: {
  etiqueta: string;
  valor: string;
  onCambio: (v: string) => void;
}) {
  return (
    <label className="campo">
      {etiqueta}
      <input
        inputMode="decimal"
        placeholder="0,00"
        autoComplete="off"
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
      />
    </label>
  );
}

function Fecha({
  etiqueta = 'Fecha',
  valor,
  min,
  max,
  onCambio,
}: {
  etiqueta?: string;
  valor: string;
  min?: string;
  max: string;
  onCambio: (v: string) => void;
}) {
  return (
    <label className="campo">
      {etiqueta}
      <input
        type="date"
        required
        min={min}
        max={max}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
      />
    </label>
  );
}

function PieFormulario({ error, enviando }: { error: string | null; enviando: boolean }) {
  return (
    <>
      {error && (
        <p className="aviso aviso-error" role="alert">
          {error}
        </p>
      )}
      <button className="boton boton-principal" disabled={enviando}>
        {enviando ? 'Guardando…' : 'Guardar'}
      </button>
    </>
  );
}

const MAL_IMPORTE = 'Escribe un importe válido, por ejemplo 1500.';

interface PropsFormulario {
  dia: string;
  onCerrar: () => void;
  onGuardado: () => Promise<void>;
}

function FormularioInicio({ dia, inicio, onCerrar, onGuardado }: PropsFormulario & { inicio?: Operacion }) {
  const [id] = useState(() => inicio?.id ?? crearId());
  const [importe, setImporte] = useState(inicio ? centimosATexto(inicio.importe_centimos) : '');
  const [fecha, setFecha] = useState(inicio?.fecha ?? `${dia.slice(0, 7)}-01`);
  const f = useGuardar(onGuardado);

  function enviar(e: SyntheticEvent) {
    e.preventDefault();
    const centimos = parsearImporte(importe);
    if (centimos === null) return f.setError(MAL_IMPORTE);
    f.guardar(() =>
      guardarOperacion({
        id,
        posicion_id: null,
        tipo: 'inicio',
        fecha,
        importe_centimos: centimos,
        valor_centimos: null,
      }),
    );
  }

  return (
    <Hoja titulo="Saldo inicial" abierta={f.visible} onCerrar={onCerrar}>
      <form className="formulario" onSubmit={enviar}>
        <Importe etiqueta="Ahorrado, sin contar inversiones (€)" valor={importe} onCambio={setImporte} />
        <Fecha etiqueta="Cuenta desde el día" valor={fecha} max={dia} onCambio={setFecha} />
        <p className="ayuda">
          Pon lo que tenías justo antes de ese día: lo apuntado desde entonces, ese día incluido, se suma o se
          resta solo.
        </p>
        <PieFormulario error={f.error} enviando={f.enviando} />
      </form>
    </Hoja>
  );
}

function FormularioAjuste({ dia, ahorro, onCerrar, onGuardado }: PropsFormulario & { ahorro: number }) {
  const [id] = useState(crearId);
  // La diferencia se calcula con el ahorro de cuando se abrió: guardar lo recarga.
  const [antes] = useState(ahorro);
  const [importe, setImporte] = useState('');
  const f = useGuardar(onGuardado);

  function enviar(e: SyntheticEvent) {
    e.preventDefault();
    const centimos = parsearImporte(importe);
    if (centimos === null) return f.setError(MAL_IMPORTE);
    if (centimos === antes) return f.setVisible(false);
    f.guardar(() =>
      guardarOperacion({
        id,
        posicion_id: null,
        tipo: 'ajuste',
        fecha: dia,
        importe_centimos: centimos - antes,
        valor_centimos: null,
      }),
    );
  }

  return (
    <Hoja titulo="Ajustar ahorro" abierta={f.visible} onCerrar={onCerrar}>
      <form className="formulario" onSubmit={enviar}>
        <p className="ayuda">
          La app calcula {formatearEuros(antes)}. Escribe lo que tienes de verdad y la diferencia queda como
          un ajuste, sin tocar tus gastos ni ingresos.
        </p>
        <Importe etiqueta="Ahorro real (€)" valor={importe} onCambio={setImporte} />
        <PieFormulario error={f.error} enviando={f.enviando} />
      </form>
    </Hoja>
  );
}

function FormularioNueva({ dia, onCerrar, onGuardado }: PropsFormulario) {
  const [ids] = useState(() => ({ posicion: crearId(), operacion: crearId() }));
  const [nombre, setNombre] = useState('');
  const [nueva, setNueva] = useState(true);
  const [importe, setImporte] = useState('');
  const [valor, setValor] = useState('');
  const [fecha, setFecha] = useState(dia);
  const f = useGuardar(onGuardado);

  function enviar(e: SyntheticEvent) {
    e.preventDefault();
    const metido = parsearImporte(importe);
    const vale = parsearImporte(valor);
    if (!nombre.trim()) return f.setError('Ponle un nombre.');
    if (metido === null || (nueva && metido === 0) || (!nueva && vale === null)) {
      return f.setError(MAL_IMPORTE);
    }
    f.guardar(async () => {
      await guardarPosicion({ id: ids.posicion, nombre: nombre.trim() });
      await guardarOperacion({
        id: ids.operacion,
        posicion_id: ids.posicion,
        tipo: nueva ? 'aportar' : 'alta',
        fecha,
        importe_centimos: metido,
        valor_centimos: nueva ? null : vale,
      });
    });
  }

  return (
    <Hoja titulo="Nueva inversión" abierta={f.visible} onCerrar={onCerrar}>
      <form className="formulario" onSubmit={enviar}>
        <div className="segmentado" role="group" aria-label="Cuándo la compraste">
          <button type="button" aria-pressed={nueva} onClick={() => setNueva(true)}>
            La compro ahora
          </button>
          <button type="button" aria-pressed={!nueva} onClick={() => setNueva(false)}>
            Ya la tenía
          </button>
        </div>
        <p className="ayuda">
          {nueva
            ? 'El dinero sale de tu ahorro. La comisión apúntala aparte, como un gasto.'
            : 'No se resta del ahorro: tu saldo inicial no debe incluirla.'}
        </p>
        <label className="campo">
          Nombre
          <input value={nombre} maxLength={60} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <Importe
          etiqueta={nueva ? 'Cuánto metes (€)' : 'Cuánto metiste (€)'}
          valor={importe}
          onCambio={setImporte}
        />
        {!nueva && <Importe etiqueta="Cuánto vale (€)" valor={valor} onCambio={setValor} />}
        <Fecha valor={fecha} max={dia} onCambio={setFecha} />
        <PieFormulario error={f.error} enviando={f.enviando} />
      </form>
    </Hoja>
  );
}

type Accion = 'aportar' | 'vender' | 'valor' | 'nombre';

function HojaPosicion({
  dia,
  posicion,
  estado,
  operaciones,
  onCerrar,
  onCambio,
}: {
  dia: string;
  posicion: Posicion;
  estado: EstadoPosicion;
  operaciones: Operacion[];
  onCerrar: () => void;
  onCambio: () => Promise<void>;
}) {
  const [accion, setAccion] = useState<Accion | null>(null);
  const [id, setId] = useState(crearId);
  const [importe, setImporte] = useState('');
  const [antes, setAntes] = useState('');
  const [fecha, setFecha] = useState(dia);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [visible, setVisible] = useState(true);
  const [nombre, setNombre] = useState(posicion.nombre);
  // Recargar al borrarla la quitaría de golpe, sin animación: se recarga al acabar de cerrarse.
  const [borrada, setBorrada] = useState(false);

  // Lo que valía al acabar ese día, no hoy: con él se reparte lo metido entre lo vendido y lo que queda.
  const valorEl = (el: string) => centimosATexto(estadoPosicion(operaciones, el).valor);

  function elegir(nuevaAccion: Accion) {
    setAccion(nuevaAccion);
    setImporte('');
    setAntes(valorEl(fecha));
    setNombre(posicion.nombre);
    setError(null);
  }

  function cambiarFecha(nueva: string) {
    setFecha(nueva);
    setAntes(valorEl(nueva));
  }

  async function ejecutar(hacer: () => Promise<void>, alAcabar: () => void) {
    setEnviando(true);
    setError(null);
    try {
      await hacer();
      alAcabar();
    } catch (e) {
      setError(`No se ha guardado: ${(e as Error).message}`);
    } finally {
      setEnviando(false);
    }
  }

  function enviar(e: SyntheticEvent) {
    e.preventDefault();
    if (!accion) return;
    if (accion === 'nombre') {
      if (!nombre.trim()) return setError('Ponle un nombre.');
      return ejecutar(
        async () => {
          await guardarPosicion({ id: posicion.id, nombre: nombre.trim() });
          await onCambio();
        },
        () => setAccion(null),
      );
    }
    const centimos = parsearImporte(importe);
    const valorAntes = parsearImporte(antes);
    if (centimos === null || (accion !== 'valor' && centimos === 0)) return setError(MAL_IMPORTE);
    if (accion === 'vender' && (valorAntes === null || valorAntes < centimos)) {
      return setError('No puedes vender más de lo que valía la inversión.');
    }
    ejecutar(
      async () => {
        await guardarOperacion({
          id,
          posicion_id: posicion.id,
          tipo: accion,
          fecha,
          importe_centimos: accion === 'valor' ? 0 : centimos,
          valor_centimos: accion === 'valor' ? centimos : accion === 'vender' ? valorAntes : null,
        });
        await onCambio();
      },
      () => {
        setAccion(null);
        setId(crearId());
      },
    );
  }

  return (
    <Hoja
      titulo={posicion.nombre}
      abierta={visible}
      onCerrar={() => {
        onCerrar();
        if (borrada) onCambio();
      }}
    >
      <div className="formulario">
        <p className="ayuda">
          Vale {formatearEuros(estado.valor)}. Metido: {formatearEuros(estado.coste)}. Sin vender:{' '}
          {ganancia(estado)}.{estado.realizado !== 0 && ` Ya vendido: ${conSigno(estado.realizado)}.`}
        </p>
        <div className="segmentado segmentado-3" role="group" aria-label="Qué apuntar">
          <button type="button" aria-pressed={accion === 'aportar'} onClick={() => elegir('aportar')}>
            Aportar
          </button>
          <button type="button" aria-pressed={accion === 'vender'} onClick={() => elegir('vender')}>
            Vender
          </button>
          <button type="button" aria-pressed={accion === 'valor'} onClick={() => elegir('valor')}>
            Nuevo valor
          </button>
        </div>
        {accion && accion !== 'nombre' && (
          <form className="formulario" onSubmit={enviar}>
            <Importe
              etiqueta={
                accion === 'aportar'
                  ? 'Cuánto metes, sin comisión (€)'
                  : accion === 'vender'
                    ? 'Cuánto vendes, sin restar comisión (€)'
                    : 'Cuánto vale ahora (€)'
              }
              valor={importe}
              onCambio={setImporte}
            />
            {accion === 'vender' && (
              <Importe etiqueta="Cuánto valía todo justo antes (€)" valor={antes} onCambio={setAntes} />
            )}
            <Fecha valor={fecha} min={operaciones[0]?.fecha} max={dia} onCambio={cambiarFecha} />
            <PieFormulario error={error} enviando={enviando} />
          </form>
        )}
        {!accion && error && (
          <p className="aviso aviso-error" role="alert">
            {error}
          </p>
        )}
        <Historia operaciones={[...operaciones].reverse()} onCambio={onCambio} />
        {accion === 'nombre' ? (
          <form className="formulario" onSubmit={enviar}>
            <label className="campo">
              Nombre
              <input value={nombre} maxLength={60} onChange={(e) => setNombre(e.target.value)} />
            </label>
            <PieFormulario error={error} enviando={enviando} />
          </form>
        ) : (
          <p className="patrimonio-acciones">
            <button type="button" className="enlace" onClick={() => elegir('nombre')}>
              Cambiar nombre
            </button>
          </p>
        )}
        <BotonBorrar
          className="boton boton-peligro"
          disabled={enviando}
          titulo={`¿Borrar «${posicion.nombre}»?`}
          detalle="Se borra con todos sus apuntes, y el ahorro se recalcula como si nunca hubiera existido. Si la has vendido, no la borres: apunta la venta."
          onConfirmar={() =>
            ejecutar(
              () => borrarPosicion(posicion.id),
              () => {
                setBorrada(true);
                setVisible(false);
              },
            )
          }
        >
          Borrar inversión
        </BotonBorrar>
      </div>
    </Hoja>
  );
}
