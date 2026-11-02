import { formatearEuros } from '../lib/importes';
import type { Tipo } from '../lib/tipos';
import { IconoCategoria } from './Iconos';

interface Props {
  icono?: string;
  titulo?: string;
  detalle: string;
  tipo: Tipo;
  centimos: number;
  onClick: () => void;
}

export function FilaMovimiento({ icono = '', titulo, detalle, tipo, centimos, onClick }: Props) {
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
      </span>
    </button>
  );
}
