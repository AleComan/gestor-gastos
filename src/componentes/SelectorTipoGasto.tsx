import { TIPOS_GASTO, type TipoGasto } from '../lib/tipos';

interface Props {
  valor: TipoGasto | null;
  onCambio: (valor: TipoGasto | null) => void;
}

/** Opcional: volver a pulsar la opción elegida la quita. */
export function SelectorTipoGasto({ valor, onCambio }: Props) {
  return (
    <div className="campo">
      Tipo de gasto (opcional)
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
