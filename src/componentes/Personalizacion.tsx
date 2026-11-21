import { type CSSProperties, useState } from 'react';
import { guardarTema, leerTema, msHastaElCirculo, PALETAS, TEMA_INICIAL, type Tema } from '../lib/tema';
import { conTransicion, sinMovimiento } from '../lib/transicion';

type Campo = 'modo' | 'letra' | 'esquinas' | 'movimiento';

interface PropsOpciones<K extends Campo> {
  titulo: string;
  campo: K;
  opciones: [Tema[K], string][];
  tema: Tema;
  onCambio: (cambio: Partial<Tema>, origen: HTMLElement) => void;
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
            onClick={(e) => onCambio({ [campo]: valor }, e.currentTarget)}
          >
            {etiqueta}
          </button>
        ))}
      </div>
    </div>
  );
}

const BOLIGRAFOS: { valor: Tema['boligrafos']; etiqueta: string }[] = [
  { valor: 'rojo-azul', etiqueta: 'Rojo y azul' },
  { valor: 'rojo-verde', etiqueta: 'Rojo y verde' },
  { valor: 'rojo-turquesa', etiqueta: 'Rojo y turquesa' },
  { valor: 'naranja-azul', etiqueta: 'Naranja y azul' },
  { valor: 'naranja-violeta', etiqueta: 'Naranja y violeta' },
  { valor: 'fucsia-verde', etiqueta: 'Fucsia y verde' },
  { valor: 'fucsia-turquesa', etiqueta: 'Fucsia y turquesa' },
  { valor: 'sepia-azul', etiqueta: 'Sepia y azul' },
  { valor: 'sepia-turquesa', etiqueta: 'Sepia y turquesa' },
];

function useTema() {
  const [tema, setTema] = useState(leerTema);

  /** El tema nuevo se abre en círculo desde el centro del botón tocado, también con teclado. */
  function cambiar(cambio: Partial<Tema>, origen: HTMLElement) {
    const nuevo = { ...tema, ...cambio };
    const { innerWidth: ancho, innerHeight: alto } = window;
    const caja = origen.getBoundingClientRect();
    const x = caja.x + caja.width / 2;
    const y = caja.y + caja.height / 2;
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
    const radio = Math.hypot(Math.max(x, ancho - x), Math.max(y, alto - y));
    const transicion = conTransicion(() => {
      aplicar();
      barraNueva = barra.content;
      barra.content = barraAntes;
      // Aplicar el tema borra los estilos en línea de la raíz: el punto y el radio se ponen después.
      const raiz = document.documentElement.style;
      raiz.setProperty('--x', `${x}px`);
      raiz.setProperty('--y', `${y}px`);
      raiz.setProperty('--radio', `${radio}px`);
    }, 'tema');
    (transicion?.finished ?? Promise.resolve()).finally(() => (barra.content = barraNueva));
    // Safari 26 tiñe su barra de abajo con el fondo de las pestañas, pero solo lo relee cuando aparecen: se quitan y se
    // vuelven a poner en su sitio cuando el círculo llega abajo, para que su barra cambie a la vez y no al acabar.
    const pestanas = document.querySelector('.pestanas');
    setTimeout(
      () => pestanas?.parentNode?.insertBefore(pestanas, pestanas.nextSibling),
      transicion ? msHastaElCirculo(alto - y, radio) : 0,
    );
  }

  return { tema, cambiar };
}

/** Lo que más se cambia: modo, color principal y bolígrafos, con una página de muestra que los enseña al momento. */
export function Aspecto() {
  const { tema, cambiar } = useTema();
  const paleta = PALETAS.find((p) => p.id === tema.paleta) ?? PALETAS[0];
  const boligrafos = BOLIGRAFOS.find((b) => b.valor === tema.boligrafos) ?? BOLIGRAFOS[0];
  return (
    <section className="tarjeta">
      <h2>Cómo se ve</h2>
      <div className="muestra-pagina" aria-hidden="true">
        <span className="muestra-lomo" />
        <div className="muestra-renglones">
          <p>
            <span>Café</span>
            <span data-tipo="gasto">3,20 €</span>
          </p>
          <p>
            <span>Nómina</span>
            <span data-tipo="ingreso">1.200,00 €</span>
          </p>
        </div>
      </div>
      <Opciones
        titulo="Modo"
        campo="modo"
        opciones={[
          ['sistema', 'Sistema'],
          ['claro', 'Claro'],
          ['oscuro', 'Oscuro'],
        ]}
        tema={tema}
        onCambio={cambiar}
      />
      <div>
        <h3>
          Color principal <span className="ajuste-elegido">{paleta.nombre}</span>
        </h3>
        <div className="categorias muestras muestras-compactas" role="group" aria-label="Color principal">
          {PALETAS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="categoria"
              aria-pressed={tema.paleta === p.id}
              onClick={(e) => cambiar({ paleta: p.id }, e.currentTarget)}
            >
              <span className="muestra-tapa" style={{ '--muestra': p.color } as CSSProperties} />
              <span className="oculto">{p.nombre}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3>
          Bolígrafos <span className="ajuste-elegido">{boligrafos.etiqueta}</span>
        </h3>
        <div className="categorias muestras muestras-compactas" role="group" aria-label="Bolígrafos">
          {BOLIGRAFOS.map((b) => (
            <button
              key={b.valor}
              type="button"
              className="categoria"
              aria-pressed={tema.boligrafos === b.valor}
              onClick={(e) => cambiar({ boligrafos: b.valor }, e.currentTarget)}
            >
              <span className="muestra-boligrafos" aria-hidden="true">
                {b.valor.split('-').map((tinta) => (
                  <span key={tinta} style={{ background: `var(--boli-${tinta})` }} />
                ))}
              </span>
              <span className="oculto">{b.etiqueta}</span>
            </button>
          ))}
        </div>
        <p className="ayuda">
          El primero es lo que gastas y el segundo lo que entra. Con daltonismo, rojo y verde se confunden.
        </p>
      </div>
    </section>
  );
}

export function Personalizacion() {
  const { tema, cambiar } = useTema();
  const comun = { tema, onCambio: cambiar };

  return (
    <div className="personalizacion">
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
            ['normal', 'Activadas'],
            ['reducido', 'Desactivadas'],
          ]}
          {...comun}
          // Sin elegir, se marca lo que el sistema ha decidido, que index.html ya ha aplicado.
          tema={{ ...tema, movimiento: sinMovimiento() ? 'reducido' : 'normal' }}
        />
        <p className="ayuda">
          Pasar página, abrir hojas y el resto del movimiento. Sin elegir, sigue al sistema.
        </p>
      </section>

      <button type="button" className="boton" onClick={(e) => cambiar(TEMA_INICIAL, e.currentTarget)}>
        Restablecer toda la personalización
      </button>
    </div>
  );
}
