import { TIPOS_GASTO, type TipoGasto } from '../lib/tipos';

interface Props {
  valor: TipoGasto | null;
  onCambio: (valor: TipoGasto | null) => void;
  etiqueta?: string;
}

/** Opcional: volver a pulsar la opción elegida la quita. */
export function SelectorTipoGasto({ valor, onCambio, etiqueta = 'Tipo de gasto (opcional)' }: Props) {
  return (
    <div className="campo">
      {etiqueta}
      <div className="segmentado segmentado-3" role="group" aria-label="Tipo de gasto">
        {TIPOS_GASTO.map((t) => (
          <button
            key={t.valor}
            type="button"
            aria-pressed={valor === t.valor}
            onClick={() => onCambio(valor === t.valor ? null : t.valor)}
          >
            {t.etiqueta}
          </button>
        ))}
      </div>
    </div>
  );
}
