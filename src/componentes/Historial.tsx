import { mesDe, nombreDia } from '../lib/fechas';
import { formatearEuros } from '../lib/importes';
import type { Categoria, Movimiento, Subcategoria } from '../lib/tipos';

interface Props {
  movimientos: Movimiento[];
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  mes: string;
  cargando: boolean;
  onEditar: (m: Movimiento) => void;
}

export function Historial({ movimientos, categorias, subcategorias, mes, cargando, onEditar }: Props) {
  const porId = new Map(categorias.map((c) => [c.id, c]));
  const nombresSub = new Map(subcategorias.map((s) => [s.id, s.nombre]));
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
          <ul className="tarjeta lista lista-filas">
            {lista.map((m) => {
              const categoria = porId.get(m.categoria_id);
              const titulo = m.descripcion || categoria?.nombre;
              const detalle = [
                titulo !== categoria?.nombre ? categoria?.nombre : null,
                nombresSub.get(m.subcategoria_id ?? ''),
                m.pagado_centimos !== null ? `Pagaste ${formatearEuros(m.pagado_centimos)}` : null,
                m.recurrente_id ? 'Recurrente' : null,
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <li key={m.id}>
                  <button className="movimiento" onClick={() => onEditar(m)}>
                    <span className="icono-ficha" aria-hidden="true">
                      {categoria?.icono}
                    </span>
                    <span className="movimiento-texto">
                      <span className="movimiento-titulo">{titulo}</span>
                      <span className="movimiento-detalle">{detalle}</span>
                    </span>
                    <span className="movimiento-importe" data-tipo={m.tipo}>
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
