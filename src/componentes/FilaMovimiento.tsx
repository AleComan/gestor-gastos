import { formatearEuros } from '../lib/importes';
import type { Tipo } from '../lib/tipos';
import { IconoCategoria } from './Iconos';

interface Props {
  icono?: string;
  titulo?: string;
  detalle: string;
  tipo: Tipo;
  centimos: number;
  /** Solo si pagaste más que tu parte. */
  pagado?: number | null;
  onClick: () => void;
}

export function FilaMovimiento({ icono = '', titulo, detalle, tipo, centimos, pagado, onClick }: Props) {
  return (
    <button className="movimiento" onClick={onClick}>
      <span className="icono-ficha" aria-hidden="true">
        <IconoCategoria valor={icono} />
      </span>
      <span className="movimiento-texto">
        <span className="movimiento-titulo">{titulo}</span>{' '}
        <span className="movimiento-detalle">{detalle}</span>
      </span>
      <span className="movimiento-importe" data-tipo={tipo}>
        {tipo === 'gasto' ? '−' : '+'}
        {formatearEuros(centimos)}
        {pagado != null && <small>de {formatearEuros(pagado)}</small>}
      </span>
    </button>
  );
}
