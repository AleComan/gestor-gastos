import { useEffect, useRef, useState } from 'react';
import { mesCorto, nombreMes } from '../lib/fechas';
import { formatearEuros } from '../lib/importes';
import {
  evolucion,
  gastosPorCategoria,
  type GastoCategoria,
  MESES_EVOLUCION,
  OBJETIVO_503020,
  type PuntoEvolucion,
  reparto503020,
  type Reparto503020,
  techoEje,
  textoPorcentaje,
  totalesMes,
} from '../lib/resumen';
import type { Categoria, Movimiento } from '../lib/tipos';

interface Props {
  movimientos: Movimiento[];
  categorias: Categoria[];
  mes: string;
  cargando: boolean;
}

const DURACION_CIFRA_MS = 800;

/** Hace correr una cifra hasta su valor. Solo es la vista: siempre termina en el valor exacto. */
function useCifraAnimada(objetivo: number): number {
  const [valor, setValor] = useState(() =>
    matchMedia('(prefers-reduced-motion: reduce)').matches ? objetivo : 0,
  );
  const refValor = useRef(valor);

  useEffect(() => {
    const desde = refValor.current;
    if (desde === objetivo) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      refValor.current = objetivo;
      setValor(objetivo);
      return;
    }
    const inicio = performance.now();
    let id = requestAnimationFrame(function paso(ahora) {
      const avance = Math.min((ahora - inicio) / DURACION_CIFRA_MS, 1);
      refValor.current = Math.round(desde + (objetivo - desde) * (1 - (1 - avance) ** 3));
      setValor(refValor.current);
      if (avance < 1) id = requestAnimationFrame(paso);
    });
    return () => cancelAnimationFrame(id);
  }, [objetivo]);

  return valor;
}

export function Resumen({ movimientos, categorias, mes, cargando }: Props) {
  const totales = totalesMes(movimientos, mes);
  const balance = useCifraAnimada(totales.balance);
  const ingresos = useCifraAnimada(totales.ingresos);
  const gastos = useCifraAnimada(totales.gastos);
  const porCategoria = gastosPorCategoria(movimientos, categorias, mes);
  const reparto = reparto503020(movimientos, mes);
  const puntos = evolucion(movimientos, mes, MESES_EVOLUCION);
  // Mientras llega la primera carga no hay que enseñar un balance de 0 € que no es real.
  const sinDatos = cargando && movimientos.length === 0;
  const cifra = (centimos: number) => (sinDatos ? '—' : formatearEuros(centimos));

  return (
    <div className="resumen">
      <section className="tarjeta tarjeta-balance" data-negativo={totales.balance < 0}>
        <p className="etiqueta">Balance del mes</p>
        <p className="cifra-principal">{cifra(balance)}</p>
        <div className="cifras">
          <div>
            <p className="etiqueta">
              <i className="muestra muestra-ingresos" /> Ingresos
            </p>
            <p className="cifra">{cifra(ingresos)}</p>
          </div>
          <div>
            <p className="etiqueta">
              <i className="muestra muestra-gastos" /> Gastos
            </p>
            <p className="cifra">{cifra(gastos)}</p>
          </div>
        </div>
        {totales.adelantado > 0 && (
          <p className="ayuda">
            Además adelantaste {formatearEuros(totales.adelantado)} por otras personas, que no cuentan como
            gasto.
          </p>
        )}
      </section>

      <section className="tarjeta">
        <h2>Gastos por categoría</h2>
        {porCategoria.length > 0 ? (
          <BarrasCategoria filas={porCategoria} total={totales.gastos} />
        ) : (
          <p className="vacio">{cargando ? 'Cargando…' : 'Sin gastos este mes.'}</p>
        )}
      </section>

      {reparto.ingresos > 0 && reparto.necesidades + reparto.deseos > 0 && (
        <Regla503020 reparto={reparto} />
      )}

      <section className="tarjeta">
        <h2>Ingresos y gastos</h2>
        <GraficoEvolucion puntos={puntos} />
      </section>
    </div>
  );
}

function BarrasCategoria({ filas, total }: { filas: GastoCategoria[]; total: number }) {
  const maximo = filas[0].total;
  return (
    <ul className="barras">
      {filas.map(({ categoria, total: valor }) => (
        <li key={categoria.id} className="barra-fila">
          <div className="barra-cabecera">
            <span>
              <span aria-hidden="true">{categoria.icono}</span> {categoria.nombre}
            </span>
            <span className="barra-valor">
              {formatearEuros(valor)}{' '}
              <span className="barra-porcentaje">{textoPorcentaje(valor, total)}</span>
            </span>
          </div>
          <div className="barra-pista">
            <div className="barra" style={{ width: `${Math.max((valor / maximo) * 100, 1)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function etiquetaEje(centimos: number): string {
  const euros = centimos / 100;
  if (euros >= 1000) return `${(euros / 1000).toLocaleString('es-ES')}K €`;
  return `${euros.toLocaleString('es-ES')} €`;
}

function altura(valor: number, techo: number): string {
  if (valor <= 0) return '0';
  return `max(2px, ${(valor / techo) * 100}%)`;
}

function GraficoEvolucion({ puntos }: { puntos: PuntoEvolucion[] }) {
  const ultimo = puntos.length - 1;
  const [activo, setActivo] = useState(ultimo);
  useEffect(() => setActivo(ultimo), [puntos[ultimo].mes, ultimo]);

  const techo = techoEje(Math.max(...puntos.flatMap((p) => [p.ingresos, p.gastos])));
  if (techo === 0) return <p className="vacio">Aún no hay datos en estos meses.</p>;

  const seleccionado = puntos[activo];
  return (
    <>
      <div className="lectura" aria-live="polite">
        <span className="lectura-mes">{nombreMes(seleccionado.mes)}</span>
        <span>
          <i className="muestra muestra-ingresos" /> <strong>{formatearEuros(seleccionado.ingresos)}</strong>{' '}
          ingresos
        </span>
        <span>
          <i className="muestra muestra-gastos" /> <strong>{formatearEuros(seleccionado.gastos)}</strong>{' '}
          gastos
        </span>
      </div>

      <div className="grafico" aria-hidden="true">
        <div className="grafico-eje">
          <span>{etiquetaEje(techo)}</span>
          <span>{etiquetaEje(techo / 2)}</span>
          <span>0 €</span>
        </div>
        <div className="grafico-area">
          <div className="grafico-rejilla">
            <i />
            <i />
            <i />
          </div>
          {puntos.map((p, i) => (
            <button
              key={p.mes}
              tabIndex={-1}
              className="grafico-grupo"
              data-activo={i === activo}
              onPointerEnter={() => setActivo(i)}
              onClick={() => setActivo(i)}
            >
              <span className="columnas">
                <span className="columna columna-ingresos" style={{ height: altura(p.ingresos, techo) }} />
                <span className="columna columna-gastos" style={{ height: altura(p.gastos, techo) }} />
              </span>
              <span className="grafico-mes">{mesCorto(p.mes)}</span>
            </button>
          ))}
        </div>
      </div>

      <details className="detalle-tabla">
        <summary>Ver como tabla</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              <th scope="col">Ingresos</th>
              <th scope="col">Gastos</th>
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
    { nombre: 'Necesidades', valor: reparto.necesidades, objetivo: OBJETIVO_503020.necesidades, limite: true },
    { nombre: 'Deseos', valor: reparto.deseos, objetivo: OBJETIVO_503020.deseos, limite: true },
    { nombre: 'Ahorro', valor: reparto.ahorro, objetivo: OBJETIVO_503020.ahorro, limite: false },
  ];
  return (
    <section className="tarjeta">
      <h2>Regla 50/30/20</h2>
      <p className="ayuda">Sobre tus ingresos del mes: gasta como mucho el 50 % en necesidades y el 30 % en deseos, y ahorra al menos el 20 %.</p>
      <ul className="barras">
        {filas.map((f) => {
          const porcentaje = (f.valor / reparto.ingresos) * 100;
          const bien = f.limite ? porcentaje <= f.objetivo : porcentaje >= f.objetivo;
          return (
            <li key={f.nombre} className="barra-fila">
              <div className="barra-cabecera">
                <span>{f.nombre}</span>
                <span className="barra-valor">
                  {formatearEuros(f.valor)}{' '}
                  <span className="barra-porcentaje">
                    {Math.round(porcentaje)} % de {f.objetivo} % {bien ? '✓' : '⚠'}
                  </span>
                </span>
              </div>
              <div className="barra-pista">
                <div className="barra" style={{ width: `${Math.min(Math.max(porcentaje, 1), 100)}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      {reparto.sinClasificar > 0 && (
        <p className="ayuda">
          Hay {formatearEuros(reparto.sinClasificar)} en gastos sin tipo; no cuentan en necesidades ni en
          deseos, pero sí restan del ahorro.
        </p>
      )}
    </section>
  );
}
