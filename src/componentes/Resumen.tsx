import { type SyntheticEvent, useState } from 'react';
import { borrarNota, guardarNota } from '../lib/api';
import { escribir, leer } from '../lib/cola';
import { diaCorto, diasDelMes, mesCorto, mesDe, mesEnFrase, nombreMes, sumarMeses } from '../lib/fechas';
import { formatearEuros, formatearEurosRedondo } from '../lib/importes';
import {
  type Calendario,
  calendarioMes,
  cierreMes,
  DIAS_CIERRE,
  evolucion,
  finVentana,
  gastosMesAnterior,
  gastosPorCategoria,
  type GastoCategoria,
  MESES_EVOLUCION,
  OBJETIVO_503020,
  type PorEncima,
  porEncimaDeLoNormal,
  previsionMes,
  type PuntoEvolucion,
  reparto503020,
  type Reparto503020,
  techoEje,
  textoPorcentaje,
  type TopeMes,
  topesDelMes,
  totalesMes,
  type TotalesMes,
} from '../lib/resumen';
import type { Categoria, Movimiento, NotaMes } from '../lib/tipos';
import { conTransicion, nombreTransicion } from '../lib/transicion';
import { Esqueleto, Vacio } from './Estados';
import { Hoja } from './Hoja';
import { IconoCategoria } from './Iconos';
import { ConmutadorPeriodo, VistaAnual } from './VistaAnual';

const CATEGORIAS_A_LA_VISTA = 5;

interface Props {
  movimientos: Movimiento[];
  categorias: Categoria[];
  notas: NotaMes[];
  mes: string;
  /** Hoy: en el mes en curso se compara con el anterior hasta el mismo día. */
  dia: string;
  cargando: boolean;
  /** Si no se pudo cargar no se dice que el mes está vacío: el aviso de error ya lo cuenta. */
  fallo: boolean;
  anual: boolean;
  onAnual: (anual: boolean) => void;
  onMes: (mes: string) => void;
  onVerCategoria: (categoriaId: string) => void;
  onVerDia: (fecha: string) => void;
  onCambioNotas: () => void;
  onApuntar: () => void;
}

const CLAVE_CIERRE = 'libreta.cierre';
const CLAVE_BASE_REPARTO = 'libreta.base-reparto';

/** Sobre qué se calcula el porcentaje de cada categoría: el gasto del mes o los ingresos del mes. */
type BaseReparto = 'gasto' | 'ingresos';

export function Resumen({
  movimientos,
  categorias,
  notas,
  mes,
  dia,
  cargando,
  fallo,
  anual,
  onAnual,
  onMes,
  onVerCategoria,
  onVerDia,
  onCambioNotas,
  onApuntar,
}: Props) {
  // El último mes cuyo cierre se ha visto en este móvil.
  const [cierreVisto, setCierreVisto] = useState(() => leer<string>(CLAVE_CIERRE, ''));
  const [baseElegida, setBaseElegida] = useState<BaseReparto>(() =>
    leer<BaseReparto>(CLAVE_BASE_REPARTO, 'gasto') === 'ingresos' ? 'ingresos' : 'gasto',
  );
  const totales = totalesMes(movimientos, mes);
  // Sin ingresos apuntados no hay sobre qué calcular: se vuelve al gasto sin tocar lo elegido.
  const baseReparto: BaseReparto = totales.ingresos > 0 ? baseElegida : 'gasto';
  const porCategoria = gastosPorCategoria(movimientos, categorias, mes);
  const reparto = reparto503020(movimientos, mes);
  const [fin, setFin] = useState(mes);
  const finActual = finVentana(fin, mes, MESES_EVOLUCION);
  if (finActual !== fin) setFin(finActual);
  const puntos = evolucion(movimientos, finActual, MESES_EVOLUCION);
  const hayAlgo = totales.gastos > 0 || totales.ingresos > 0;
  const enCurso = mes === mesDe(dia);
  const mesPasado = sumarMeses(mesDe(dia), -1);
  const verCierre =
    enCurso &&
    Number(dia.slice(8)) <= DIAS_CIERRE &&
    cierreVisto !== mesPasado &&
    totalesMes(movimientos, mesPasado).gastos > 0;
  const topes = topesDelMes(movimientos, categorias, mes);
  const calendario = calendarioMes(movimientos, mes, dia);
  const nota = notas.find((n) => n.mes === mes);

  function elegirBase(base: BaseReparto) {
    escribir(CLAVE_BASE_REPARTO, base);
    setBaseElegida(base);
  }

  function cerrarCierre() {
    escribir(CLAVE_CIERRE, mesPasado);
    conTransicion(() => setCierreVisto(mesPasado));
  }

  if (anual) {
    return (
      <VistaAnual
        movimientos={movimientos}
        categorias={categorias}
        mesActual={mesDe(dia)}
        onAnual={onAnual}
        onApuntar={onApuntar}
      />
    );
  }

  // Mientras llega la primera carga no hay que enseñar un mes vacío que no es real.
  if (cargando && movimientos.length === 0) return <Esqueleto />;
  if (fallo && movimientos.length === 0) return null;

  return (
    <div className="resumen">
      <ConmutadorPeriodo anual={false} onCambio={onAnual} />
      {verCierre && (
        <Cierre
          movimientos={movimientos}
          categorias={categorias}
          mes={mesPasado}
          nota={notas.find((n) => n.mes === mesPasado)}
          onVer={() => {
            cerrarCierre();
            onMes(mesPasado);
          }}
          onCerrar={cerrarCierre}
        />
      )}
      {hayAlgo ? (
        <Lectura
          totales={totales}
          mes={mes}
          enCurso={enCurso}
          anterior={gastosMesAnterior(movimientos, mes, dia)}
          prevision={mes === mesDe(dia) ? previsionMes(movimientos, dia) : null}
          // Con tope, Topes ya dice cómo va: compararla también con lo normal repetiría lo mismo.
          porEncima={porEncimaDeLoNormal(
            movimientos,
            categorias.filter((c) => !c.tope_centimos),
            mes,
          )}
        />
      ) : (
        <Vacio accion="Apuntar un gasto" onAccion={onApuntar}>
          Este mes aún no hay nada apuntado.
        </Vacio>
      )}
      {(hayAlgo || nota) && <NotaDelMes key={mes} mes={mes} nota={nota} onCambio={onCambioNotas} />}

      {porCategoria.length > 0 && (
        <section className="tarjeta" style={nombreTransicion('adonde')}>
          <h2>Adónde ha ido</h2>
          {totales.ingresos > 0 && (
            <div className="conmutador" role="group" aria-label="Porcentaje sobre">
              <button aria-pressed={baseReparto === 'gasto'} onClick={() => elegirBase('gasto')}>
                Del gasto
              </button>
              <button aria-pressed={baseReparto === 'ingresos'} onClick={() => elegirBase('ingresos')}>
                De los ingresos
              </button>
            </div>
          )}
          <Reparto
            key={mes}
            filas={porCategoria}
            total={totales.gastos}
            baseDelPorcentaje={baseReparto === 'ingresos' ? totales.ingresos : totales.gastos}
            onVer={onVerCategoria}
          />
        </section>
      )}

      {topes.length > 0 && (
        <Topes topes={topes} ritmo={enCurso ? Number(dia.slice(8)) / diasDelMes(mes) : null} />
      )}

      {hayAlgo && <Dias calendario={calendario} hoy={dia} onVerDia={onVerDia} />}

      {reparto.ingresos > 0 && reparto.necesidades + reparto.deseos > 0 && <Regla503020 reparto={reparto} />}

      {puntos.some((p) => p.ingresos > 0 || p.gastos > 0) && (
        <section className="tarjeta" style={nombreTransicion('seis-meses')}>
          <h2>Seis meses</h2>
          {/* Tocar un mes no desliza la página, que movería el gráfico bajo el dedo: la frase y las barras se recolocan. */}
          <GraficoEvolucion
            puntos={puntos}
            mes={mes}
            notas={notas}
            onMes={(m) => conTransicion(() => onMes(m))}
          />
        </section>
      )}
    </div>
  );
}

function Lectura({
  totales,
  mes,
  enCurso,
  anterior,
  prevision,
  porEncima,
}: {
  totales: TotalesMes;
  mes: string;
  enCurso: boolean;
  anterior: number;
  prevision: number | null;
  porEncima: PorEncima[];
}) {
  const frenteAnterior = totales.gastos - anterior;
  const verPrevision = prevision !== null && prevision > totales.gastos;
  const cuando = `${enCurso ? 'a estas alturas de' : 'en'} ${mesEnFrase(sumarMeses(mes, -1))}`;
  const salio = <strong data-tipo="gasto">{formatearEuros(totales.gastos)}</strong>;
  const entro = <strong data-tipo="ingreso">{formatearEuros(totales.ingresos)}</strong>;
  const diferencia = <strong>{formatearEuros(Math.abs(totales.balance))}</strong>;
  return (
    <div>
      <p className="lectura" style={nombreTransicion('lectura')}>
        {totales.ingresos === 0 ? (
          <>Han salido {salio}. Aún no has apuntado ingresos.</>
        ) : totales.gastos === 0 ? (
          <>Han entrado {entro}. Aún no has apuntado gastos.</>
        ) : (
          <>
            Han salido {salio} y han entrado {entro}.{' '}
            {totales.balance === 0 ? (
              'Cuadra al céntimo.'
            ) : totales.balance > 0 ? (
              <>Te sobran {diferencia}.</>
            ) : (
              <>Te has pasado {diferencia}.</>
            )}
          </>
        )}
      </p>
      {/* Comparación y previsión hablan del mismo gasto: van juntas, para no amontonar líneas bajo la frase. */}
      {((totales.gastos > 0 && anterior > 0) || verPrevision) && (
        <p className="ayuda lectura-nota">
          {totales.gastos > 0 &&
            anterior > 0 &&
            (frenteAnterior === 0
              ? `Has gastado lo mismo que ${cuando}. `
              : `Has gastado ${formatearEuros(Math.abs(frenteAnterior))} ${frenteAnterior > 0 ? 'más' : 'menos'} que ${cuando}. `)}
          {verPrevision &&
            `Si sigues como sueles, acabarás el mes en unos ${formatearEurosRedondo(prevision)}.`}
        </p>
      )}
      {porEncima.map(({ categoria, diferencia }) => (
        <p key={categoria.id} className="ayuda lectura-nota">
          {enCurso
            ? `${categoria.nombre} ya va ${formatearEuros(diferencia)} por encima de lo que sueles gastar en un mes.`
            : `En ${categoria.nombre} gastaste ${formatearEuros(diferencia)} más de lo normal.`}
        </p>
      ))}
      {totales.adelantado > 0 && (
        <p className="ayuda lectura-nota">
          Además adelantaste {formatearEuros(totales.adelantado)} por otras personas, que no cuentan como
          gasto.
        </p>
      )}
    </div>
  );
}

function Reparto({
  filas,
  total,
  baseDelPorcentaje,
  onVer,
}: {
  filas: GastoCategoria[];
  /** El gasto del mes: la barra siempre se mide contra él, para que no salte al cambiar el porcentaje. */
  total: number;
  /** Lo que vale 100 % en el número de cada fila: el gasto o los ingresos del mes. */
  baseDelPorcentaje: number;
  onVer: (categoriaId: string) => void;
}) {
  const [todas, setTodas] = useState(false);
  // La categoría tocada se convierte en el filtro de Historial.
  const [elegida, setElegida] = useState<string | null>(null);
  const restantes = filas.length - CATEGORIAS_A_LA_VISTA;
  // Enseñar una sola restante tras un botón ocuparía lo mismo que enseñarla.
  const visibles = todas || restantes <= 1 ? filas : filas.slice(0, CATEGORIAS_A_LA_VISTA);
  return (
    <>
      <ul className="lista lista-filas">
        {visibles.map(({ categoria, total: valor }) => (
          <li key={categoria.id} style={nombreTransicion(`rep-${categoria.id}`)}>
            <button
              className="reparto"
              aria-label={`${categoria.nombre}, ${formatearEuros(valor)}. Ver sus movimientos`}
              onClick={() => {
                setElegida(categoria.id);
                onVer(categoria.id);
              }}
            >
              <span className="reparto-datos">
                <IconoCategoria valor={categoria.icono} />
                <span className="reparto-nombre">
                  {/* Solo el texto: el hueco entero es más ancho y la animación saldría estirada. */}
                  <span style={elegida === categoria.id ? { viewTransitionName: 'filtro' } : undefined}>
                    {categoria.nombre}
                  </span>
                </span>
                <span className="reparto-porcentaje">{textoPorcentaje(valor, baseDelPorcentaje)}</span>
                <span className="reparto-importe">{formatearEuros(valor)}</span>
              </span>
              <span className="barra-pista">
                <span className="barra" style={{ width: `${Math.max((valor / total) * 100, 1)}%` }} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {visibles.length < filas.length && (
        <button className="enlace reparto-mas" onClick={() => conTransicion(() => setTodas(true))}>
          Ver las {restantes} restantes
        </button>
      )}
    </>
  );
}

function altura(valor: number, techo: number): string {
  if (valor <= 0) return '0';
  return `max(2px, ${(valor / techo) * 100}%)`;
}

function GraficoEvolucion({
  puntos,
  mes,
  notas,
  onMes,
}: {
  puntos: PuntoEvolucion[];
  mes: string;
  notas: NotaMes[];
  onMes: (mes: string) => void;
}) {
  const notaDe = (m: string) => notas.find((n) => n.mes === m)?.texto;
  const techo = techoEje(Math.max(...puntos.flatMap((p) => [p.ingresos, p.gastos])));
  return (
    <>
      <p className="leyenda">
        <span>
          <i className="muestra muestra-ingresos" /> Entró
        </span>
        <span>
          <i className="muestra muestra-gastos" /> Salió
        </span>
      </p>
      <div className="grafico">
        {puntos.map((p) => (
          <button
            key={p.mes}
            className="grafico-grupo"
            aria-label={`${nombreMes(p.mes)}: entró ${formatearEuros(p.ingresos)}, salió ${formatearEuros(p.gastos)}${notaDe(p.mes) ? `. Nota: ${notaDe(p.mes)}` : ''}`}
            aria-pressed={p.mes === mes}
            onClick={() => onMes(p.mes)}
          >
            <span className="columnas">
              <span className="columna columna-ingresos" style={{ height: altura(p.ingresos, techo) }} />
              <span className="columna columna-gastos" style={{ height: altura(p.gastos, techo) }} />
            </span>
            <span className="grafico-mes" data-nota={Boolean(notaDe(p.mes))}>
              {mesCorto(p.mes)}
            </span>
          </button>
        ))}
      </div>

      <details className="plegable">
        <summary>Ver como tabla</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              <th scope="col">Entró</th>
              <th scope="col">Salió</th>
            </tr>
          </thead>
          <tbody>
            {puntos.map((p) => (
              <tr key={p.mes}>
                <th scope="row">{nombreMes(p.mes)}</th>
                <td>{formatearEuros(p.ingresos)}</td>
                <td>{formatearEuros(p.gastos)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

function Regla503020({ reparto }: { reparto: Reparto503020 }) {
  const filas = [
    {
      nombre: 'Necesidades y fijos',
      valor: reparto.necesidades,
      objetivo: OBJETIVO_503020.necesidades,
      limite: true,
    },
    { nombre: 'Deseos', valor: reparto.deseos, objetivo: OBJETIVO_503020.deseos, limite: true },
    { nombre: 'Ahorro', valor: reparto.ahorro, objetivo: OBJETIVO_503020.ahorro, limite: false },
  ];
  return (
    <section className="tarjeta" style={nombreTransicion('regla')}>
      <h2>Regla 50/30/20</h2>
      <ul className="lista lista-filas">
        {filas.map((f) => {
          const porcentaje = (f.valor / reparto.ingresos) * 100;
          const bien = f.limite ? porcentaje <= f.objetivo : porcentaje >= f.objetivo;
          return (
            <li key={f.nombre} className="regla" data-ahorro={!f.limite}>
              <div className="regla-cabecera">
                <span>{f.nombre}</span>
                <span className="regla-nota" data-mal={!bien}>
                  {String(Math.round(porcentaje)).replace('-', '−')} % ·{' '}
                  {bien
                    ? `${f.limite ? 'máx.' : 'mín.'} ${f.objetivo} %`
                    : `${f.limite ? 'te pasas de' : 'no llegas a'} ${f.objetivo} %`}
                </span>
              </div>
              <div className="regla-pista">
                <div className="barra" style={{ width: `${Math.min(Math.max(porcentaje, 0), 100)}%` }} />
                <i className="regla-objetivo" style={{ left: `${f.objetivo}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      {reparto.sinClasificar > 0 && (
        <p className="ayuda">
          Hay {formatearEuros(reparto.sinClasificar)} en gastos sin tipo: no cuentan en necesidades ni en
          deseos, pero sí restan del ahorro.
        </p>
      )}
      <details className="plegable">
        <summary>Cómo se calcula</summary>
        <p className="ayuda">
          Sobre tus ingresos del mes: gasta como mucho el 50 % en necesidades y gastos fijos y el 30 % en
          deseos, y ahorra al menos el 20 %. La línea de cada barra es ese objetivo.
        </p>
      </details>
    </section>
  );
}

/** La primera semana del mes, el mes pasado se cierra en una página: lo que pasó, en pocas líneas. */
function Cierre({
  movimientos,
  categorias,
  mes,
  nota,
  onVer,
  onCerrar,
}: {
  movimientos: Movimiento[];
  categorias: Categoria[];
  mes: string;
  nota?: NotaMes;
  onVer: () => void;
  onCerrar: () => void;
}) {
  const { totales, primeras, mayor, sinGastar } = cierreMes(movimientos, categorias, mes);
  const salieron = <strong data-tipo="gasto">{formatearEuros(totales.gastos)}</strong>;
  const nombres = primeras.map((p) => p.categoria.nombre);
  const categoriaMayor = categorias.find((c) => c.id === mayor?.categoria_id)?.nombre;
  return (
    <section className="tarjeta cierre" style={nombreTransicion('cierre')}>
      <h2>
        {mesEnFrase(mes)[0].toUpperCase()}
        {mesEnFrase(mes).slice(1)}, cerrado
      </h2>
      <p className="lectura">
        {totales.ingresos === 0 ? (
          <>Salieron {salieron}.</>
        ) : (
          <>
            Salieron {salieron} y entraron{' '}
            <strong data-tipo="ingreso">{formatearEuros(totales.ingresos)}</strong>
            {totales.balance >= 0 ? (
              <>
                : ahorraste <strong>{formatearEuros(totales.balance)}</strong> (
                {textoPorcentaje(totales.balance, totales.ingresos)}).
              </>
            ) : (
              <>
                : te pasaste <strong>{formatearEuros(-totales.balance)}</strong>.
              </>
            )}
          </>
        )}
      </p>
      <ul className="ayuda cierre-datos">
        {nombres.length > 0 && (
          <li>
            Lo que más:{' '}
            {nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres[0]}.
          </li>
        )}
        {mayor && (
          <li>
            El gasto más grande: {formatearEuros(mayor.importe_centimos)} en{' '}
            {mayor.descripcion || categoriaMayor}.
          </li>
        )}
        <li>{sinGastar === 1 ? 'Un día sin gastar.' : `${sinGastar} días sin gastar.`}</li>
        {nota && <li>Nota: «{nota.texto}»</li>}
      </ul>
      <div className="cierre-acciones">
        <button type="button" className="enlace" onClick={onVer}>
          Ver {mesEnFrase(mes)}
        </button>
        <button
          type="button"
          className="enlace"
          aria-label={`Quitar el cierre de ${mesEnFrase(mes)}`}
          onClick={onCerrar}
        >
          Hecho
        </button>
      </div>
    </section>
  );
}

/** Una nota libre para el mes, que se escribe en una hoja. */
function NotaDelMes({ mes, nota, onCambio }: { mes: string; nota?: NotaMes; onCambio: () => void }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      {nota ? (
        <p className="nota-mes">
          <span>«{nota.texto}»</span>
          <button type="button" className="enlace" onClick={() => setAbierta(true)}>
            Editar nota
          </button>
        </p>
      ) : (
        <button type="button" className="enlace nota-mes-nueva" onClick={() => setAbierta(true)}>
          Añadir una nota a este mes
        </button>
      )}
      {abierta && <HojaNota mes={mes} nota={nota} onCambio={onCambio} onCerrar={() => setAbierta(false)} />}
    </>
  );
}

function HojaNota({
  mes,
  nota,
  onCambio,
  onCerrar,
}: {
  mes: string;
  nota?: NotaMes;
  onCambio: () => void;
  onCerrar: () => void;
}) {
  // La hoja baja primero; `onCerrar` llega cuando ha terminado.
  const [visible, setVisible] = useState(true);
  const [texto, setTexto] = useState(nota?.texto ?? '');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function hacer(accion: () => Promise<void>) {
    setEnviando(true);
    setError(null);
    try {
      await accion();
      onCambio();
      setVisible(false);
    } catch (err) {
      setError((err as Error).message);
      setEnviando(false);
    }
  }

  function guardar(e: SyntheticEvent) {
    e.preventDefault();
    const limpio = texto.trim();
    // Guardarla vacía es quitarla.
    if (!limpio) return hacer(() => (nota ? borrarNota(mes) : Promise.resolve()));
    hacer(() => guardarNota(mes, limpio));
  }

  return (
    <Hoja titulo={`Nota de ${mesEnFrase(mes)}`} abierta={visible} onCerrar={onCerrar}>
      <form className="formulario" onSubmit={guardar}>
        <label className="campo">
          Qué pasó este mes
          <input
            maxLength={200}
            placeholder="Mudanza, boda de Ana…"
            enterKeyHint="done"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <span className="ayuda">Se ve en Resumen y en el gráfico, para recordarlo más adelante.</span>
        </label>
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
        {nota && (
          <button
            type="button"
            className="boton boton-peligro"
            disabled={enviando}
            onClick={() => hacer(() => borrarNota(mes))}
          >
            Borrar la nota
          </button>
        )}
      </form>
    </Hoja>
  );
}

/** Cuánto llevas de cada tope. En el mes en curso, la línea marca cuánto del mes ha pasado. */
function Topes({ topes, ritmo }: { topes: TopeMes[]; ritmo: number | null }) {
  return (
    <section className="tarjeta" style={nombreTransicion('topes')}>
      <h2>Topes</h2>
      <ul className="lista lista-filas">
        {topes.map(({ categoria, gastado, tope }) => {
          const pasado = gastado > tope;
          return (
            <li key={categoria.id} className="regla" data-mal={pasado}>
              <div className="regla-cabecera">
                <span>{categoria.nombre}</span>
                <span className="regla-nota" data-mal={pasado}>
                  {formatearEuros(gastado)} de {formatearEuros(tope)} ·{' '}
                  {pasado
                    ? `te pasas ${formatearEuros(gastado - tope)}`
                    : `quedan ${formatearEuros(tope - gastado)}`}
                </span>
              </div>
              <div className="regla-pista">
                <div className="barra" style={{ width: `${Math.min((gastado / tope) * 100, 100)}%` }} />
                {ritmo !== null && <i className="regla-objetivo" style={{ left: `${ritmo * 100}%` }} />}
              </div>
            </li>
          );
        })}
      </ul>
      {ritmo !== null && <p className="ayuda">La línea marca cuánto del mes ha pasado.</p>}
    </section>
  );
}

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** El mes en una rejilla: cuanto más oscuro, más gasto del día a día. Tocar un día lo abre en Historial. */
function Dias({
  calendario,
  hoy,
  onVerDia,
}: {
  calendario: Calendario;
  hoy: string;
  onVerDia: (fecha: string) => void;
}) {
  const { hueco, dias, sinGastar } = calendario;
  return (
    <section className="tarjeta" style={nombreTransicion('dias')}>
      <h2>Días</h2>
      <p className="ayuda">
        {sinGastar === 1 ? 'Un día sin gastar' : `${sinGastar} días sin gastar`}, sin contar recurrentes.
      </p>
      <div className="calendario" role="group" aria-label="Gasto de cada día">
        {DIAS_SEMANA.map((d) => (
          <span key={d} className="calendario-semana" aria-hidden="true">
            {d}
          </span>
        ))}
        {dias.map((d, i) => (
          <button
            key={d.fecha}
            type="button"
            className="calendario-dia"
            style={i === 0 ? { gridColumnStart: hueco + 1 } : undefined}
            data-nivel={d.nivel}
            aria-current={d.fecha === hoy ? 'date' : undefined}
            disabled={d.futuro || d.gastos === 0}
            aria-label={`${diaCorto(d.fecha, hoy)}: ${d.futuro ? 'aún no ha llegado' : d.gastos > 0 ? formatearEuros(d.gastos) : 'sin gastos'}`}
            onClick={() => onVerDia(d.fecha)}
          >
            {Number(d.fecha.slice(8))}
          </button>
        ))}
      </div>
    </section>
  );
}
