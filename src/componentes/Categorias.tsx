import { type FormEvent, useState } from 'react';
import { actualizarCategoria, borrarCategoria, crearCategoria } from '../lib/api';
import type { Categoria, Tipo } from '../lib/tipos';
import { BotonBorrar } from './BotonBorrar';
import { Hoja } from './Hoja';

interface Props {
  categorias: Categoria[];
  onCambio: () => void;
}

type Abierta = { tipo: Tipo; inicial?: Categoria };

export function Categorias({ categorias, onCambio }: Props) {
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
  onCerrar,
  onGuardado,
}: Abierta & { onCerrar: () => void; onGuardado: () => void }) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [icono, setIcono] = useState(inicial?.icono ?? '');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const limpio = nombre.trim();
    if (!limpio) return setError('Escribe un nombre.');
    const emoji = icono.trim() || '🏷️';

    setEnviando(true);
    setError(null);
    try {
      if (inicial) await actualizarCategoria(inicial.id, limpio, emoji);
      else await crearCategoria(limpio, tipo, emoji);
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
        {error && (
          <p className="aviso aviso-error" role="alert">
            {error}
          </p>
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
