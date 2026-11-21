import { useState } from 'react';
import { mesCorto, mesDe, mesEnFrase, nombreMes, sumarMeses } from '../lib/fechas';
import { formatearEuros, formatearEurosRedondo } from '../lib/importes';
import {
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
  totalesMes,
  type TotalesMes,
} from '../lib/resumen';
import type { Categoria, Movimiento } from '../lib/tipos';
import { conTransicion, nombreTransicion } from '../lib/transicion';
import { Esqueleto, Vacio } from './Estados';
import { IconoCategoria } from './Iconos';
import { ConmutadorPeriodo, VistaAnual } from './VistaAnual';

const CATEGORIAS_A_LA_VISTA = 5;

interface Props {
  movimientos: Movimiento[];
  categorias: Categoria[];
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
  onApuntar: () => void;
}

export function Resumen({
  movimientos,
  categorias,
  mes,
  dia,
  cargando,
  fallo,
  anual,
  onAnual,
  onMes,
  onVerCategoria,
  onApuntar,
}: Props) {
  const totales = totalesMes(movimientos, mes);
  const porCategoria = gastosPorCategoria(movimientos, categorias, mes);
  const reparto = reparto503020(movimientos, mes);
  const [fin, setFin] = useState(mes);
  const finActual = finVentana(fin, mes, MESES_EVOLUCION);
  if (finActual !== fin) setFin(finActual);
  const puntos = evolucion(movimientos, finActual, MESES_EVOLUCION);
  const hayAlgo = totales.gastos > 0 || totales.ingresos > 0;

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
      {hayAlgo ? (
        <Lectura
          totales={totales}
          mes={mes}
          enCurso={mes === mesDe(dia)}
          anterior={gastosMesAnterior(movimientos, mes, dia)}
          prevision={mes === mesDe(dia) ? previsionMes(movimientos, dia) : null}
          porEncima={porEncimaDeLoNormal(movimientos, categorias, mes)}
        />
      ) : (
        <Vacio accion="Apuntar un gasto" onAccion={onApuntar}>
          Este mes aún no hay nada apuntado.
        </Vacio>
      )}

      {porCategoria.length > 0 && (
        <section className="tarjeta" style={nombreTransicion('adonde')}>
          <h2>Adónde ha ido</h2>
          <Reparto key={mes} filas={porCategoria} total={totales.gastos} onVer={onVerCategoria} />
        </section>
      )}

      {reparto.ingresos > 0 && reparto.necesidades + reparto.deseos > 0 && <Regla503020 reparto={reparto} />}

      {puntos.some((p) => p.ingresos > 0 || p.gastos > 0) && (
        <section className="tarjeta" style={nombreTransicion('seis-meses')}>
          <h2>Seis meses</h2>
          {/* Tocar un mes no desliza la página, que movería el gráfico bajo el dedo: la frase y las barras se recolocan. */}
          <GraficoEvolucion puntos={puntos} mes={mes} onMes={(m) => conTransicion(() => onMes(m))} />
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
      {totales.gastos > 0 && anterior > 0 && (
        <p className="ayuda lectura-nota">
          {frenteAnterior === 0
            ? `Has gastado lo mismo que ${cuando}.`
            : `Has gastado ${formatearEuros(Math.abs(frenteAnterior))} ${frenteAnterior > 0 ? 'más' : 'menos'} que ${cuando}.`}
        </p>
      )}
      {prevision !== null && prevision > totales.gastos && (
        <p className="ayuda lectura-nota">
          Si sigues como sueles, acabarás el mes en unos {formatearEurosRedondo(prevision)}.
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
  onVer,
}: {
  filas: GastoCategoria[];
  total: number;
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
                <span className="reparto-porcentaje">{textoPorcentaje(valor, total)}</span>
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
  onMes,
}: {
  puntos: PuntoEvolucion[];
  mes: string;
  onMes: (mes: string) => void;
}) {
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
            aria-label={`${nombreMes(p.mes)}: entró ${formatearEuros(p.ingresos)}, salió ${formatearEuros(p.gastos)}`}
            aria-pressed={p.mes === mes}
            onClick={() => onMes(p.mes)}
          >
            <span className="columnas">
              <span className="columna columna-ingresos" style={{ height: altura(p.ingresos, techo) }} />
              <span className="columna columna-gastos" style={{ height: altura(p.gastos, techo) }} />
            </span>
            <span className="grafico-mes">{mesCorto(p.mes)}</span>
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
