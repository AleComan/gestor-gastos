import { type SyntheticEvent, useState } from 'react';
import {
  actualizarCategoria,
  borrarCategoria,
  borrarSubcategoria,
  crearCategoria,
  crearSubcategoria,
} from '../lib/api';
import { CLAVES_ICONO, type ClaveIcono, claveIcono, ICONOS } from '../lib/iconos';
import { centimosATexto, parsearImporte } from '../lib/importes';
import type { Categoria, Subcategoria, Tipo, TipoGasto } from '../lib/tipos';
import { BotonBorrar } from './BotonBorrar';
import { Hoja } from './Hoja';
import { IconoCategoria, IconoMas, IconoPapelera } from './Iconos';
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
                  <IconoCategoria valor={c.icono} />
                  <span className="categoria-nombre">{c.nombre}</span>
                </button>
              ))}
            <button
              className="categoria categoria-nueva"
              aria-label={`Nueva categoría de ${t === 'gasto' ? 'gastos' : 'ingresos'}`}
              onClick={() => setAbierta({ tipo: t })}
            >
              <IconoMas />
              <span className="categoria-nombre">Nueva</span>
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
}: Abierta & {
  subcategorias: Subcategoria[];
  onCambio: () => void;
  onCerrar: () => void;
}) {
  // Al guardar o cancelar la hoja baja primero; `onCerrar` llega cuando ha terminado.
  const [visible, setVisible] = useState(true);
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [icono, setIcono] = useState<ClaveIcono>(claveIcono(inicial?.icono ?? ''));
  const [tipoGasto, setTipoGasto] = useState<TipoGasto | null>(inicial?.tipo_gasto_defecto ?? null);
  const [tope, setTope] = useState(inicial?.tope_centimos ? centimosATexto(inicial.tope_centimos) : '');
  // Las subcategorías se aplican al guardar, como lo demás: Cancelar no deja nada hecho.
  const [altas, setAltas] = useState<string[]>([]);
  const [bajas, setBajas] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e: SyntheticEvent) {
    e.preventDefault();
    const limpio = nombre.trim();
    if (!limpio) return setError('Escribe un nombre.');
    const defecto = tipo === 'gasto' ? tipoGasto : null;
    const topeCentimos = tipo === 'gasto' && tope.trim() ? parsearImporte(tope) : null;
    if (topeCentimos === 0 || (tope.trim() && tipo === 'gasto' && topeCentimos === null)) {
      return setError('Escribe el tope como 120 o 120,50, o déjalo vacío.');
    }

    setEnviando(true);
    setError(null);
    try {
      if (inicial) await actualizarCategoria(inicial.id, limpio, icono, defecto, topeCentimos);
      else await crearCategoria(limpio, tipo, icono, defecto, topeCentimos);
      // Primero las bajas, para poder quitar un nombre y volver a añadirlo. Si algo falla, lo ya hecho sale
      // de la lista y reintentar no lo repite.
      for (const id of bajas) {
        await borrarSubcategoria(id);
        setBajas((lista) => lista.filter((x) => x !== id));
      }
      for (const alta of altas) {
        await crearSubcategoria(inicial!.id, alta);
        setAltas((lista) => lista.filter((x) => x !== alta));
      }
      onCambio();
      setVisible(false);
    } catch (err) {
      setError((err as Error).message);
      setEnviando(false);
      onCambio();
    }
  }

  async function quitar() {
    if (!inicial) return;
    setEnviando(true);
    setError(null);
    try {
      await borrarCategoria(inicial.id);
      onCambio();
      setVisible(false);
    } catch (err) {
      setError((err as Error).message);
      setEnviando(false);
    }
  }

  const delTipo = tipo === 'gasto' ? 'de gastos' : 'de ingresos';
  return (
    <Hoja
      titulo={inicial ? 'Editar categoría' : `Nueva categoría ${delTipo}`}
      abierta={visible}
      onCerrar={onCerrar}
    >
      <form className="formulario" onSubmit={guardar}>
        <label className="campo">
          Nombre
          <input required maxLength={40} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <div className="campo">
          Icono
          <div className="selector-icono" role="group" aria-label="Icono">
            {CLAVES_ICONO.map((clave) => (
              <button
                key={clave}
                type="button"
                aria-label={ICONOS[clave].nombre}
                aria-pressed={icono === clave}
                onClick={() => setIcono(clave)}
              >
                <IconoCategoria valor={clave} />
              </button>
            ))}
          </div>
        </div>
        {tipo === 'gasto' && (
          <SelectorTipoGasto
            valor={tipoGasto}
            onCambio={setTipoGasto}
            etiqueta="Tipo de gasto habitual (se rellena al apuntar)"
          />
        )}
        {tipo === 'gasto' && (
          <label className="campo">
            Tope al mes en euros (opcional)
            <input
              inputMode="decimal"
              placeholder="Sin tope"
              autoComplete="off"
              enterKeyHint="done"
              value={tope}
              onChange={(e) => setTope(e.target.value)}
            />
            <span className="ayuda">Resumen mostrará cuánto llevas gastado.</span>
          </label>
        )}
        {error && (
          <p className="aviso aviso-error" role="alert">
            {error}
          </p>
        )}
        {inicial && tipo === 'gasto' && (
          <Subcategorias
            lista={subcategorias.filter((s) => !bajas.includes(s.id))}
            altas={altas}
            disabled={enviando}
            onAlta={(nueva) => setAltas((lista) => [...lista, nueva])}
            onQuitarAlta={(nueva) => setAltas((lista) => lista.filter((x) => x !== nueva))}
            onBaja={(id) => setBajas((lista) => [...lista, id])}
          />
        )}
        <div className="fila-botones">
          <button type="button" className="boton" onClick={() => setVisible(false)}>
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
            titulo={`¿Borrar la categoría «${inicial.nombre}»?`}
            detalle="Solo se puede borrar si no tiene movimientos ni recurrentes."
            onConfirmar={quitar}
          />
        )}
      </form>
    </Hoja>
  );
}

interface PropsSubcategorias {
  lista: Subcategoria[];
  altas: string[];
  disabled: boolean;
  onAlta: (nombre: string) => void;
  onQuitarAlta: (nombre: string) => void;
  onBaja: (id: string) => void;
}

function Subcategorias({ lista, altas, disabled, onAlta, onQuitarAlta, onBaja }: PropsSubcategorias) {
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | null>(null);

  function anadir() {
    const limpio = nombre.trim();
    if (!limpio) return;
    const iguales = (otro: string) => otro.toLowerCase() === limpio.toLowerCase();
    if (altas.some(iguales) || lista.some((s) => iguales(s.nombre))) {
      setError('Ya hay una subcategoría con ese nombre.');
      return;
    }
    setError(null);
    onAlta(limpio);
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
              className="boton-icono boton-peligro"
              ariaLabel={`Borrar ${s.nombre}`}
              disabled={disabled}
              titulo={`¿Borrar la subcategoría «${s.nombre}»?`}
              detalle="Se borrará al guardar. Los movimientos se quedan en la categoría, sin subcategoría."
              onConfirmar={() => onBaja(s.id)}
            >
              <IconoPapelera />
            </BotonBorrar>
          </li>
        ))}
        {altas.map((alta) => (
          <li key={alta} className="fila-subcategoria">
            <span>{alta}</span>
            <button
              type="button"
              className="boton-icono boton-peligro"
              aria-label={`Quitar ${alta}`}
              disabled={disabled}
              onClick={() => onQuitarAlta(alta)}
            >
              <IconoPapelera />
            </button>
          </li>
        ))}
      </ul>
      {lista.length === 0 && altas.length === 0 && <p className="ayuda">Aún no tiene subcategorías.</p>}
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
        <button type="button" className="boton" disabled={disabled || !nombre.trim()} onClick={anadir}>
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
