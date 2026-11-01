import { hoy, mesDe, nombreMes, sumarMeses } from '../lib/fechas';
import { IconoAnterior, IconoSiguiente } from './Iconos';

export function SelectorMes({ mes, onCambio }: { mes: string; onCambio: (mes: string) => void }) {
  const actual = mesDe(hoy());
  return (
    <div className="selector-mes">
      <button className="boton-icono" aria-label="Mes anterior" onClick={() => onCambio(sumarMeses(mes, -1))}>
        <IconoAnterior />
      </button>
      <div className="selector-mes-centro">
        <h1 key={mes} className="selector-mes-titulo">
          {nombreMes(mes)}
        </h1>
        {mes !== actual && (
          <button className="selector-mes-volver" onClick={() => onCambio(actual)}>
            Volver a {nombreMes(actual).toLowerCase()}
          </button>
        )}
      </div>
      <button className="boton-icono" aria-label="Mes siguiente" onClick={() => onCambio(sumarMeses(mes, 1))}>
        <IconoSiguiente />
      </button>
    </div>
  );
}
