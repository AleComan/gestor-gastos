import { type CSSProperties, useRef, useState } from 'react';
import { guardarTema, leerTema, PALETAS, TEMA_INICIAL, type Tema } from '../lib/tema';
import { conTransicion } from '../lib/transicion';

type Campo = 'modo' | 'letra' | 'esquinas' | 'movimiento';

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
  // El tema nuevo se abre en círculo desde donde se ha tocado; con teclado, desde el centro.
  const refToque = useRef<{ x: number; y: number } | null>(null);

  function cambiar(cambio: Partial<Tema>) {
    const nuevo = { ...tema, ...cambio };
    const { innerWidth: ancho, innerHeight: alto } = window;
    const { x, y } = refToque.current ?? { x: ancho / 2, y: alto / 2 };
    refToque.current = null;
    const aplicar = () => {
      guardarTema(nuevo);
      setTema(nuevo);
    };
    // El círculo es para los colores: el modo y el color principal. Lo demás cambia sin más.
    if (!('modo' in cambio || 'paleta' in cambio)) return aplicar();
    // La barra del sistema no se puede animar: toma el color nuevo cuando el círculo ya lo cubre todo.
    const barra = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
    const barraAntes = barra.content;
    let barraNueva = barraAntes;
    const transicion = conTransicion(() => {
      aplicar();
      barraNueva = barra.content;
      barra.content = barraAntes;
      // Aplicar el tema borra los estilos en línea de la raíz: el punto y el radio se ponen después.
      const raiz = document.documentElement.style;
      raiz.setProperty('--x', `${x}px`);
      raiz.setProperty('--y', `${y}px`);
      raiz.setProperty('--radio', `${Math.hypot(Math.max(x, ancho - x), Math.max(y, alto - y))}px`);
    }, 'tema');
    (transicion?.finished ?? Promise.resolve()).finally(() => (barra.content = barraNueva));
  }

  const comun = { tema, onCambio: cambiar };

  return (
    <div
      className="personalizacion"
      onPointerDown={(e) => (refToque.current = { x: e.clientX, y: e.clientY })}
    >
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
        <h2>Color principal</h2>
        <div className="categorias muestras" role="group" aria-label="Color principal">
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
