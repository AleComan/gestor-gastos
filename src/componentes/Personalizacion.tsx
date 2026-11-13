import { type CSSProperties, useState } from 'react';
import { guardarTema, leerTema, PALETAS, TEMA_INICIAL, type Tema } from '../lib/tema';

type Campo = 'modo' | 'letra' | 'trazo' | 'esquinas' | 'movimiento';

interface PropsOpciones<K extends Campo> {
  titulo: string;
  campo: K;
  opciones: [Tema[K], string][];
  tema: Tema;
  onCambio: (cambio: Partial<Tema>) => void;
}

function Opciones<K extends Campo>({ titulo, campo, opciones, tema, onCambio }: PropsOpciones<K>) {
  return (
    <div className="campo">
      {titulo}
      <div
        className={`segmentado${opciones.length > 2 ? ` segmentado-${opciones.length}` : ''}`}
        role="group"
        aria-label={titulo}
      >
        {opciones.map(([valor, etiqueta]) => (
          <button
            key={valor}
            type="button"
            aria-pressed={tema[campo] === valor}
            onClick={() => onCambio({ [campo]: valor })}
          >
            {etiqueta}
          </button>
        ))}
      </div>
    </div>
  );
}

const BOLIGRAFOS: { valor: Tema['boligrafos']; etiqueta: string; gasto: string; ingreso: string }[] = [
  { valor: 'rojo-azul', etiqueta: 'Rojo y azul', gasto: 'var(--boli-rojo)', ingreso: 'var(--boli-azul)' },
  { valor: 'rojo-verde', etiqueta: 'Rojo y verde', gasto: 'var(--boli-rojo)', ingreso: 'var(--boli-verde)' },
  {
    valor: 'naranja-azul',
    etiqueta: 'Naranja y azul',
    gasto: 'var(--boli-naranja)',
    ingreso: 'var(--boli-azul)',
  },
];

export function Personalizacion() {
  const [tema, setTema] = useState(leerTema);

  function cambiar(cambio: Partial<Tema>) {
    const nuevo = { ...tema, ...cambio };
    guardarTema(nuevo);
    setTema(nuevo);
  }

  const comun = { tema, onCambio: cambiar };

  return (
    <div className="personalizacion">
      <section className="tarjeta">
        <h2>Tema</h2>
        <Opciones
          titulo="Modo"
          campo="modo"
          opciones={[
            ['sistema', 'Sistema'],
            ['claro', 'Claro'],
            ['oscuro', 'Oscuro'],
          ]}
          {...comun}
        />
      </section>

      <section className="tarjeta">
        <h2>Color de la tapa</h2>
        <div className="categorias muestras" role="group" aria-label="Color de la tapa">
          {PALETAS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="categoria"
              aria-pressed={tema.paleta === p.id}
              onClick={() => cambiar({ paleta: p.id })}
            >
              <span className="muestra-tapa" style={{ '--muestra': p.color } as CSSProperties} />
              <span className="categoria-nombre">{p.nombre}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="tarjeta">
        <h2>Bolígrafos</h2>
        <div className="categorias muestras" role="group" aria-label="Bolígrafos">
          {BOLIGRAFOS.map((b) => (
            <button
              key={b.valor}
              type="button"
              className="categoria"
              aria-pressed={tema.boligrafos === b.valor}
              onClick={() => cambiar({ boligrafos: b.valor })}
            >
              <span className="muestra-boligrafos" aria-hidden="true">
                <span style={{ background: b.gasto }} />
                <span style={{ background: b.ingreso }} />
              </span>
              <span className="categoria-nombre">{b.etiqueta}</span>
            </button>
          ))}
        </div>
        <p className="ayuda">
          El primero es lo que gastas y el segundo lo que entra. Con daltonismo, rojo y verde se confunden.
        </p>
      </section>

      <section className="tarjeta">
        <h2>Texto</h2>
        <Opciones
          titulo="Tamaño"
          campo="letra"
          opciones={[
            ['normal', 'Normal'],
            ['grande', 'Grande'],
            ['enorme', 'Muy grande'],
          ]}
          {...comun}
        />
        <Opciones
          titulo="Letra"
          campo="trazo"
          opciones={[
            ['mano', 'A mano'],
            ['recta', 'Recta'],
          ]}
          {...comun}
        />
      </section>

      <section className="tarjeta">
        <h2>Forma y movimiento</h2>
        <Opciones
          titulo="Esquinas"
          campo="esquinas"
          opciones={[
            ['rectas', 'Rectas'],
            ['suaves', 'Suaves'],
            ['redondas', 'Redondas'],
          ]}
          {...comun}
        />
        <Opciones
          titulo="Animaciones"
          campo="movimiento"
          opciones={[
            ['sistema', 'Sistema'],
            ['reducido', 'Reducidas'],
          ]}
          {...comun}
        />
      </section>

      <button type="button" className="boton" onClick={() => cambiar(TEMA_INICIAL)}>
        Restablecer
      </button>
    </div>
  );
}
