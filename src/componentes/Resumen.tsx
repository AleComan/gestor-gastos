import { useEffect, useState } from 'react';
import { mesCorto, nombreMes } from '../lib/fechas';
import { formatearEuros } from '../lib/importes';
import {
  evolucion,
  gastosPorCategoria,
  type GastoCategoria,
  MESES_EVOLUCION,
  type PuntoEvolucion,
  techoEje,
  totalesMes,
} from '../lib/resumen';
import type { Categoria, Movimiento } from '../lib/tipos';

interface Props {
  movimientos: Movimiento[];
  categorias: Categoria[];
  mes: string;
  cargando: boolean;
}

export function Resumen({ movimientos, categorias, mes, cargando }: Props) {
  const totales = totalesMes(movimientos, mes);
  const porCategoria = gastosPorCategoria(movimientos, categorias, mes);
  const puntos = evolucion(movimientos, mes, MESES_EVOLUCION);

  return (
    <div className="resumen">
      <section className="tarjeta">
        <p className="etiqueta">Balance del mes</p>
        <p className="cifra-principal">{formatearEuros(totales.balance)}</p>
        <div className="cifras">
          <div>
            <p className="etiqueta">Ingresos</p>
            <p className="cifra">{formatearEuros(totales.ingresos)}</p>
          </div>
          <div>
            <p className="etiqueta">Gastos</p>
            <p className="cifra">{formatearEuros(totales.gastos)}</p>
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
              <span className="barra-porcentaje">{Math.round((valor / total) * 100)} %</span>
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
      <div className="leyenda">
        <span>
          <i className="muestra muestra-ingresos" /> Ingresos
        </span>
        <span>
          <i className="muestra muestra-gastos" /> Gastos
        </span>
      </div>

      <div className="lectura" aria-live="polite">
        <span className="lectura-mes">{nombreMes(seleccionado.mes)}</span>
        <span>
          <i className="clave clave-ingresos" />
          <strong>{formatearEuros(seleccionado.ingresos)}</strong> ingresos
        </span>
        <span>
          <i className="clave clave-gastos" />
          <strong>{formatearEuros(seleccionado.gastos)}</strong> gastos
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
