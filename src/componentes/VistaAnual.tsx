import { useEffect, useMemo, useState } from 'react';
import { cargarMovimientos } from '../lib/api';
import { mesCorto, mesEnFrase } from '../lib/fechas';
import { formatearEuros } from '../lib/importes';
import { type ResumenAnual, resumenAnual, techoEje, textoPorcentaje } from '../lib/resumen';
import type { Categoria, Movimiento } from '../lib/tipos';
import { conTransicion } from '../lib/transicion';
import { AvisoError, Esqueleto, Vacio } from './Estados';
import { IconoAnterior, IconoCategoria, IconoSiguiente } from './Iconos';

export function ConmutadorPeriodo({
  anual,
  onCambio,
}: {
  anual: boolean;
  onCambio: (anual: boolean) => void;
}) {
  // Mes y año son páginas distintas de la libreta: el año va detrás, como el mes siguiente.
  const cambiar = (nuevo: boolean) =>
    nuevo !== anual && conTransicion(() => onCambio(nuevo), nuevo ? 'adelante' : 'atras');
  return (
    <div className="conmutador" role="group" aria-label="Periodo">
      <button aria-pressed={!anual} onClick={() => cambiar(false)}>
        Mes
      </button>
      <button aria-pressed={anual} onClick={() => cambiar(true)}>
        Año
      </button>
    </div>
  );
}

interface Props {
  /** Lo ya cargado, con la cola mezclada: sin conexión o recién apuntado, el año se ve con ello. */
  movimientos: Movimiento[];
  categorias: Categoria[];
  mesActual: string;
  onAnual: (anual: boolean) => void;
  onApuntar: () => void;
}

export function VistaAnual({ movimientos, categorias, mesActual, onAnual, onApuntar }: Props) {
  const añoActual = Number(mesActual.slice(0, 4));
  const [año, setAño] = useState(añoActual);
  const [cargado, setCargado] = useState<{ año: number; movs: Movimiento[] } | null>(null);
  const [fallo, setFallo] = useState(false);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setFallo(false);
    cargarMovimientos(`${año}-01-01`, `${año + 1}-01-01`)
      .then((movs) => vigente && setCargado({ año, movs }))
      .catch(() => vigente && setFallo(true));
    return () => {
      vigente = false;
    };
  }, [año, intento]);

  const delAño = useMemo(() => {
    const base = cargado?.año === año ? cargado.movs : [];
    const ids = new Set(base.map((m) => m.id));
    // Lo que acaba de apuntarse puede no haber llegado aún a la carga.
    return [...base, ...movimientos.filter((m) => m.fecha.startsWith(`${año}-`) && !ids.has(m.id))];
  }, [cargado, año, movimientos]);

  const r = useMemo(
    () => resumenAnual(delAño, categorias, año, mesActual),
    [delAño, categorias, año, mesActual],
  );
  const esperando = cargado?.año !== año && !fallo;
  const techo = techoEje(Math.max(...r.meses.map((m) => m.gastos)));

  return (
    <>
      <div className="selector-mes">
        <button className="boton-icono" aria-label="Año anterior" onClick={() => setAño(año - 1)}>
          <IconoAnterior />
        </button>
        <h1 className="selector-mes-titulo">{año}</h1>
        {año !== añoActual && (
          <button className="enlace selector-mes-volver" onClick={() => setAño(añoActual)}>
            Este año
          </button>
        )}
        <button
          className="boton-icono"
          aria-label="Año siguiente"
          disabled={año >= añoActual}
          onClick={() => setAño(año + 1)}
        >
          <IconoSiguiente />
        </button>
      </div>
      <div className="resumen">
        <ConmutadorPeriodo anual onCambio={onAnual} />
        {fallo && (
          <AvisoError onReintentar={() => setIntento(intento + 1)}>
            No se pudo cargar el año entero: lo que ves puede estar incompleto.
          </AvisoError>
        )}
        {esperando ? (
          <Esqueleto />
        ) : r.gastos === 0 && r.ingresos === 0 ? (
          <Vacio accion="Apuntar un gasto" onAccion={onApuntar}>
            Este año aún no hay nada apuntado.
          </Vacio>
        ) : (
          <>
            <Lectura r={r} />
            {r.gastos > 0 && (
              <section className="tarjeta">
                <h2>Mes a mes</h2>
                <div className="grafico grafico-anual">
                  {r.meses.map((p) => (
                    <div
                      key={p.mes}
                      className="grafico-grupo"
                      role="img"
                      aria-label={`${mesEnFrase(p.mes)}: ${formatearEuros(p.gastos)}`}
                      data-caro={p.mes === r.mesMasCaro}
                    >
                      <span className="columnas">
                        <span
                          className="columna columna-gastos"
                          style={{ height: p.gastos > 0 ? `max(2px, ${(p.gastos / techo) * 100}%)` : '0' }}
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
                        <th scope="col">Entró</th>
                        <th scope="col">Salió</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.meses.map((p) => (
                        <tr key={p.mes}>
                          <th scope="row">{mesEnFrase(p.mes)}</th>
                          <td>{formatearEuros(p.ingresos)}</td>
                          <td>{formatearEuros(p.gastos)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </section>
            )}
            {r.porCategoria.length > 0 && (
              <section className="tarjeta">
                <h2>Adónde ha ido</h2>
                <ul className="lista lista-filas">
                  {r.porCategoria.map(({ categoria, total }) => (
                    <li key={categoria.id} className="reparto">
                      <span className="reparto-datos">
                        <IconoCategoria valor={categoria.icono} />
                        <span className="reparto-nombre">{categoria.nombre}</span>
                        <span className="reparto-porcentaje">{textoPorcentaje(total, r.gastos)}</span>
                        <span className="reparto-importe">{formatearEuros(total)}</span>
                      </span>
                      <span className="barra-pista">
                        <span
                          className="barra"
                          style={{ width: `${Math.max((total / r.gastos) * 100, 1)}%` }}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}

function Lectura({ r }: { r: ResumenAnual }) {
  const caro = r.meses.find((m) => m.mes === r.mesMasCaro);
  return (
    <div>
      <p className="lectura">
        {r.gastos > 0 ? (
          <>
            Han salido <strong data-tipo="gasto">{formatearEuros(r.gastos)}</strong>
            {r.ingresos > 0 && (
              <>
                {' '}
                y han entrado <strong data-tipo="ingreso">{formatearEuros(r.ingresos)}</strong>
              </>
            )}
            .{' '}
          </>
        ) : (
          <>
            Han entrado <strong data-tipo="ingreso">{formatearEuros(r.ingresos)}</strong>.{' '}
          </>
        )}
        {r.ingresos > 0 &&
          (r.ahorro === 0 ? (
            'Cuadra al céntimo.'
          ) : r.ahorro > 0 ? (
            <>
              Has ahorrado <strong>{formatearEuros(r.ahorro)}</strong> (
              {textoPorcentaje(r.ahorro, r.ingresos)} de lo que entró).
            </>
          ) : (
            <>
              Te has pasado <strong>{formatearEuros(-r.ahorro)}</strong>.
            </>
          ))}
      </p>
      {r.mesesContados > 0 && r.gastos > 0 && (
        <p className="ayuda lectura-nota">
          Media de {formatearEuros(r.mediaMensual)} al mes
          {r.mesesContados < 12 ? `, contando ${r.mesesContados} meses` : ''}.
          {caro && ` El mes más caro fue ${mesEnFrase(caro.mes)}, con ${formatearEuros(caro.gastos)}.`}
        </p>
      )}
    </div>
  );
}
