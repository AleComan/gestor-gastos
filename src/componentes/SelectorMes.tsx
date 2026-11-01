import { nombreMes, sumarMeses } from '../lib/fechas';

export function SelectorMes({ mes, onCambio }: { mes: string; onCambio: (mes: string) => void }) {
  return (
    <div className="selector-mes">
      <button className="boton-icono" aria-label="Mes anterior" onClick={() => onCambio(sumarMeses(mes, -1))}>
        ‹
      </button>
      <h1 className="selector-mes-titulo">{nombreMes(mes)}</h1>
      <button className="boton-icono" aria-label="Mes siguiente" onClick={() => onCambio(sumarMeses(mes, 1))}>
        ›
      </button>
    </div>
  );
}
