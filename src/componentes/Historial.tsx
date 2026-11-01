import { mesDe, nombreDia } from '../lib/fechas';
import { formatearEuros } from '../lib/importes';
import type { Categoria, Movimiento } from '../lib/tipos';

interface Props {
  movimientos: Movimiento[];
  categorias: Categoria[];
  mes: string;
  cargando: boolean;
  onEditar: (m: Movimiento) => void;
}

export function Historial({ movimientos, categorias, mes, cargando, onEditar }: Props) {
  const porId = new Map(categorias.map((c) => [c.id, c]));
  const dias = new Map<string, Movimiento[]>();
  for (const m of movimientos) {
    if (mesDe(m.fecha) !== mes) continue;
    dias.set(m.fecha, [...(dias.get(m.fecha) ?? []), m]);
  }

  if (dias.size === 0) {
    return <p className="vacio">{cargando ? 'Cargando…' : 'No hay movimientos este mes.'}</p>;
  }

  return (
    <div className="historial">
      {[...dias].map(([dia, lista]) => (
        <section key={dia}>
          <h2 className="historial-dia">{nombreDia(dia)}</h2>
          <ul className="tarjeta lista">
            {lista.map((m) => {
              const categoria = porId.get(m.categoria_id);
              return (
                <li key={m.id}>
                  <button className="movimiento" onClick={() => onEditar(m)}>
                    <span className="movimiento-icono" aria-hidden="true">
                      {categoria?.icono}
                    </span>
                    <span className="movimiento-texto">
                      <span className="movimiento-titulo">
                        {m.descripcion || categoria?.nombre}
                        {m.recurrente_id && (
                          <span role="img" aria-label="Recurrente">
                            {' 🔁'}
                          </span>
                        )}
                      </span>
                      <span className="movimiento-detalle">
                        {m.descripcion ? categoria?.nombre : null}
                        {m.descripcion && m.pagado_centimos !== null ? ' · ' : null}
                        {m.pagado_centimos !== null ? `Pagaste ${formatearEuros(m.pagado_centimos)}` : null}
                      </span>
                    </span>
                    <span className="movimiento-importe">
                      {m.tipo === 'gasto' ? '−' : '+'}
                      {formatearEuros(m.importe_centimos)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
