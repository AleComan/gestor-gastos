import { type SyntheticEvent, useState } from 'react';
import {
  actualizarCategoria,
  borrarCategoria,
  borrarSubcategoria,
  crearCategoria,
  crearSubcategoria,
} from '../lib/api';
import type { Categoria, Subcategoria, Tipo, TipoGasto } from '../lib/tipos';
import { BotonBorrar } from './BotonBorrar';
import { Hoja } from './Hoja';
import { SelectorTipoGasto } from './SelectorTipoGasto';

interface Props {
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  onCambio: () => void;
}

type Abierta = { tipo: Tipo; inicial?: Categoria };

export function Categorias({ categorias, subcategorias, onCambio }: Props) {
  const [abierta, setAbierta] = useState<Abierta | null>(null);

  return (
    <section className="tarjeta">
      <h2>Categorías</h2>
      {(['gasto', 'ingreso'] as const).map((t) => (
        <div key={t}>
          <h3>{t === 'gasto' ? 'Gastos' : 'Ingresos'}</h3>
          <div className="categorias">
            {categorias
              .filter((c) => c.tipo === t)
              .map((c) => (
                <button
                  key={c.id}
                  className="categoria"
                  aria-label={`Editar ${c.nombre}`}
                  onClick={() => setAbierta({ tipo: t, inicial: c })}
                >
                  <span className="categoria-icono" aria-hidden="true">
                    {c.icono}
                  </span>
                  {c.nombre}
                </button>
              ))}
            <button
              className="categoria categoria-nueva"
              aria-label={`Nueva categoría de ${t === 'gasto' ? 'gastos' : 'ingresos'}`}
              onClick={() => setAbierta({ tipo: t })}
            >
              <span className="categoria-icono" aria-hidden="true">
                +
              </span>
              Nueva
            </button>
          </div>
        </div>
      ))}

      {abierta && (
        <FormularioCategoria
          {...abierta}
          subcategorias={subcategorias.filter((s) => s.categoria_id === abierta.inicial?.id)}
          onCambio={onCambio}
          onCerrar={() => setAbierta(null)}
          onGuardado={() => {
            setAbierta(null);
            onCambio();
          }}
        />
      )}
    </section>
  );
}

function FormularioCategoria({
  tipo,
  inicial,
  subcategorias,
  onCambio,
  onCerrar,
  onGuardado,
}: Abierta & {
  subcategorias: Subcategoria[];
  onCambio: () => void;
  onCerrar: () => void;
  onGuardado: () => void;
}) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [icono, setIcono] = useState(inicial?.icono ?? '');
  const [tipoGasto, setTipoGasto] = useState<TipoGasto | null>(inicial?.tipo_gasto_defecto ?? null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e: SyntheticEvent) {
    e.preventDefault();
    const limpio = nombre.trim();
    if (!limpio) return setError('Escribe un nombre.');
    const emoji = icono.trim() || '🏷️';
    const defecto = tipo === 'gasto' ? tipoGasto : null;

    setEnviando(true);
    setError(null);
    try {
      if (inicial) await actualizarCategoria(inicial.id, limpio, emoji, defecto);
      else await crearCategoria(limpio, tipo, emoji, defecto);
      onGuardado();
    } catch (err) {
      setError((err as Error).message);
      setEnviando(false);
    }
  }

  async function quitar() {
    if (!inicial) return;
    setEnviando(true);
    setError(null);
    try {
      await borrarCategoria(inicial.id);
      onGuardado();
    } catch (err) {
      setError((err as Error).message);
      setEnviando(false);
    }
  }

  const delTipo = tipo === 'gasto' ? 'de gastos' : 'de ingresos';
  return (
    <Hoja titulo={inicial ? 'Editar categoría' : `Nueva categoría ${delTipo}`} onCerrar={onCerrar}>
      <form className="formulario" onSubmit={guardar}>
        <div className="fila-campos">
          <label className="campo campo-icono">
            Emoji
            <input value={icono} maxLength={8} placeholder="🏷️" onChange={(e) => setIcono(e.target.value)} />
          </label>
          <label className="campo">
            Nombre
            <input required maxLength={40} value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </label>
        </div>
        {tipo === 'gasto' && (
          <SelectorTipoGasto
            valor={tipoGasto}
            onCambio={setTipoGasto}
            etiqueta="Tipo de gasto habitual (se rellena al apuntar)"
          />
        )}
        {error && (
          <p className="aviso aviso-error" role="alert">
            {error}
          </p>
        )}
        {inicial && tipo === 'gasto' && (
          <Subcategorias categoriaId={inicial.id} lista={subcategorias} onCambio={onCambio} />
        )}
        <div className="fila-botones">
          <button type="button" className="boton" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="boton boton-principal" disabled={enviando}>
            {enviando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
        {inicial && (
          <BotonBorrar
            className="boton boton-peligro"
            disabled={enviando}
            titulo={`¿Borrar la categoría "${inicial.nombre}"?`}
            detalle="Solo se puede borrar si no tiene movimientos ni recurrentes."
            onConfirmar={quitar}
          />
        )}
      </form>
    </Hoja>
  );
}

interface PropsSubcategorias {
  categoriaId: string;
  lista: Subcategoria[];
  onCambio: () => void;
}

/** Cambia al momento, sin esperar a "Guardar": cada alta o baja es una operación suelta. */
function Subcategorias({ categoriaId, lista, onCambio }: PropsSubcategorias) {
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true);
    setError(null);
    try {
      await accion();
      onCambio();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  async function anadir() {
    const limpio = nombre.trim();
    if (!limpio) return;
    await ejecutar(() => crearSubcategoria(categoriaId, limpio));
    setNombre('');
  }

  return (
    <div className="campo">
      Subcategorías
      <ul className="lista lista-filas">
        {lista.map((s) => (
          <li key={s.id} className="fila-subcategoria">
            <span>{s.nombre}</span>
            <BotonBorrar
              className="boton boton-peligro"
              disabled={ocupado}
              titulo={`¿Borrar la subcategoría "${s.nombre}"?`}
              detalle="Los movimientos se quedan en la categoría, sin subcategoría."
              onConfirmar={() => ejecutar(() => borrarSubcategoria(s.id))}
            />
          </li>
        ))}
      </ul>
      {lista.length === 0 && <p className="ayuda">Aún no tiene subcategorías.</p>}
      <div className="fila-campos">
        <input
          aria-label="Nueva subcategoría"
          placeholder="Nueva subcategoría"
          maxLength={40}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              anadir();
            }
          }}
        />
        <button type="button" className="boton" disabled={ocupado || !nombre.trim()} onClick={anadir}>
          Añadir
        </button>
      </div>
      {error && (
        <p className="aviso aviso-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
