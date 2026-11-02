import { mesDe, nombreDia } from '../lib/fechas';
import { formatearEuros } from '../lib/importes';
import type { Categoria, Movimiento, Subcategoria } from '../lib/tipos';
import { Esqueleto, Vacio } from './Estados';
import { FilaMovimiento } from './FilaMovimiento';

interface Props {
  movimientos: Movimiento[];
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  mes: string;
  cargando: boolean;
  /** Si no se pudo cargar no se dice que el mes está vacío: el aviso de error ya lo cuenta. */
  fallo: boolean;
  onEditar: (m: Movimiento) => void;
  onApuntar: () => void;
}

export function Historial({
  movimientos,
  categorias,
  subcategorias,
  mes,
  cargando,
  fallo,
  onEditar,
  onApuntar,
}: Props) {
  const porId = new Map(categorias.map((c) => [c.id, c]));
  const nombresSub = new Map(subcategorias.map((s) => [s.id, s.nombre]));
  const dias = new Map<string, Movimiento[]>();
  for (const m of movimientos) {
    if (mesDe(m.fecha) !== mes) continue;
    dias.set(m.fecha, [...(dias.get(m.fecha) ?? []), m]);
  }

  if (dias.size === 0) {
    if (cargando) return <Esqueleto />;
    if (fallo) return null;
    return (
      <Vacio accion="Apuntar un gasto" onAccion={onApuntar}>
        Esta página está en blanco.
      </Vacio>
    );
  }

  return (
    <div className="historial">
      {[...dias].map(([dia, lista]) => (
        <section key={dia}>
          <h2 className="historial-dia">{nombreDia(dia)}</h2>
          <ul className="lista lista-filas">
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
                  <FilaMovimiento
                    icono={categoria?.icono}
                    titulo={titulo}
                    detalle={detalle}
                    tipo={m.tipo}
                    centimos={m.importe_centimos}
                    onClick={() => onEditar(m)}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
