import { useEffect, useRef, useState } from 'react';
import { cargarMovimientos } from '../lib/api';
import { diaCorto, fechaCorta, hoy, mesDe } from '../lib/fechas';
import { agruparPorDia, filtrarHistorial, unirConTodos } from '../lib/historial';
import { formatearEuros } from '../lib/importes';
import { conTransicion, nombreTransicion } from '../lib/transicion';
import type { Categoria, Movimiento, Subcategoria } from '../lib/tipos';
import { Esqueleto, Vacio } from './Estados';
import { FilaMovimiento } from './FilaMovimiento';
import { Hoja } from './Hoja';
import { IconoBuscar, IconoCategoria, IconoCerrar, IconoFiltro } from './Iconos';

interface Props {
  movimientos: Movimiento[];
  /** Lo apuntado que aún no se ha subido, con lo que hay que contar en su fila. */
  pendientes: Map<string, string>;
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  mes: string;
  cargando: boolean;
  /** Si no se pudo cargar no se dice que el mes está vacío: el aviso de error ya lo cuenta. */
  fallo: boolean;
  filtro: string | null;
  /** Al abrir, se coloca en este día. */
  irADia?: string | null;
  onFiltro: (categoriaId: string | null) => void;
  onEditar: (m: Movimiento) => void;
  onApuntar: () => void;
}

// Con más filas, recolocarlas una a una pesa demasiado en el móvil: la lista cambia sin más.
const MAX_FILAS_ANIMADAS = 80;

export function Historial({
  movimientos,
  pendientes,
  categorias,
  subcategorias,
  mes,
  cargando,
  fallo,
  filtro,
  irADia,
  onFiltro,
  onEditar,
  onApuntar,
}: Props) {
  const [busqueda, setBusqueda] = useState('');
  const [eligiendo, setEligiendo] = useState(false);
  const refBusqueda = useRef<HTMLInputElement>(null);
  // Se filtra al acabar de cerrarse la hoja: si no, las filas pasarían por encima de ella.
  const refElegida = useRef<string | null>(null);
  // Al buscar se busca en todos los meses: se cargan una vez y valen mientras esta pantalla siga abierta.
  const buscando = busqueda.trim() !== '';
  const [todos, setTodos] = useState<Movimiento[] | null>(null);
  const [sinTodos, setSinTodos] = useState(false);

  useEffect(() => {
    if (!buscando || todos || sinTodos) return;
    cargarMovimientos()
      .then(setTodos)
      // Sin conexión, o si falla, se busca en lo que ya hay.
      .catch(() => setSinTodos(true));
  }, [buscando, todos, sinTodos]);

  useEffect(() => {
    if (irADia) document.getElementById(`dia-${irADia}`)?.scrollIntoView({ block: 'start' });
  }, [irADia]);

  const porId = new Map(categorias.map((c) => [c.id, c]));
  const nombresSub = new Map(subcategorias.map((s) => [s.id, s.nombre]));
  // shortcut: con miles de coincidencias se pintan todas, mejorar si la búsqueda se nota lenta en el móvil.
  const lista = filtrarHistorial(buscando && todos ? unirConTodos(movimientos, todos) : movimientos, {
    mes: buscando ? null : mes,
    categoriaId: filtro,
    busqueda,
    categorias,
    subcategorias,
  });
  const dias = agruparPorDia(lista);
  const filtrando = Boolean(filtro || busqueda.trim());
  const animarFilas = lista.length <= MAX_FILAS_ANIMADAS;
  const sumar = (tipo: Movimiento['tipo']) =>
    lista.reduce((s, m) => s + (m.tipo === tipo ? m.importe_centimos : 0), 0);

  function filtrar(categoriaId: string | null) {
    conTransicion(() => onFiltro(categoriaId));
  }

  function quitarFiltros() {
    conTransicion(() => {
      setBusqueda('');
      onFiltro(null);
    });
  }

  return (
    <div className="historial">
      <div className="buscador">
        <IconoBuscar />
        <input
          ref={refBusqueda}
          type="search"
          aria-label="Buscar en todos los meses"
          placeholder="Buscar en todos los meses"
          enterKeyHint="search"
          autoComplete="off"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        {busqueda && (
          <button
            type="button"
            className="boton-icono"
            aria-label="Vaciar la búsqueda"
            onClick={() => {
              setBusqueda('');
              refBusqueda.current?.focus();
            }}
          >
            <IconoCerrar />
          </button>
        )}
        {filtro ? (
          <button
            type="button"
            className="filtro-activo"
            aria-label={`Quitar el filtro de ${porId.get(filtro)?.nombre}`}
            onClick={() => filtrar(null)}
          >
            {porId.get(filtro)?.nombre}
            <IconoCerrar />
          </button>
        ) : (
          <button
            type="button"
            className="boton-icono"
            aria-label="Filtrar por categoría"
            onClick={() => setEligiendo(true)}
          >
            <IconoFiltro />
          </button>
        )}
      </div>

      {buscando && sinTodos && (
        <p className="ayuda">No se han cargado todos los meses: la búsqueda solo llega a los que ya están.</p>
      )}

      {lista.length > 0 && (
        <p className="historial-totales">
          {filtrando && <span>{lista.length === 1 ? '1 movimiento' : `${lista.length} movimientos`}</span>}
          {sumar('gasto') > 0 && <span>Gastos {formatearEuros(sumar('gasto'))}</span>}
          {sumar('ingreso') > 0 && <span>Ingresos {formatearEuros(sumar('ingreso'))}</span>}
        </p>
      )}

      {dias.map((dia) => (
        <section key={dia.fecha} id={`dia-${dia.fecha}`} className="historial-seccion">
          <h2 className="historial-dia" style={nombreTransicion(`dia-${dia.fecha}`, animarFilas)}>
            {mesDe(dia.fecha) === mes ? diaCorto(dia.fecha) : fechaConAño(dia.fecha)}
            {dia.movimientos.length > 1 && dia.gastos > 0 && <span>−{formatearEuros(dia.gastos)}</span>}
          </h2>
          <ul className="lista lista-filas">
            {dia.movimientos.map((m) => {
              const categoria = porId.get(m.categoria_id);
              const titulo = m.descripcion || categoria?.nombre;
              const detalle = [
                titulo !== categoria?.nombre ? categoria?.nombre : null,
                nombresSub.get(m.subcategoria_id ?? ''),
                m.recurrente_id ? 'Recurrente' : null,
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <li key={m.id} style={nombreTransicion(`mov-${m.id}`, animarFilas)}>
                  <FilaMovimiento
                    icono={categoria?.icono}
                    titulo={titulo}
                    detalle={detalle}
                    estado={pendientes.get(m.id)}
                    tipo={m.tipo}
                    centimos={m.importe_centimos}
                    pagado={m.pagado_centimos}
                    onClick={() => onEditar(m)}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {dias.length === 0 &&
        (cargando ? (
          <Esqueleto />
        ) : fallo ? null : filtrando ? (
          <Vacio accion="Quitar filtros" onAccion={quitarFiltros}>
            {buscando ? 'Nada coincide en ningún mes.' : 'Nada coincide en este mes.'}
          </Vacio>
        ) : (
          <Vacio accion="Apuntar un gasto" onAccion={onApuntar}>
            Esta página está en blanco.
          </Vacio>
        ))}

      <Hoja
        titulo="Filtrar por categoría"
        ligera
        abierta={eligiendo}
        onCerrar={() => {
          setEligiendo(false);
          if (refElegida.current) filtrar(refElegida.current);
          refElegida.current = null;
        }}
      >
        {(['gasto', 'ingreso'] as const).map((tipo) => (
          <div key={tipo}>
            <h3>{tipo === 'gasto' ? 'Gastos' : 'Ingresos'}</h3>
            <div className="categorias">
              {categorias
                .filter((c) => c.tipo === tipo)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="categoria"
                    onClick={() => {
                      refElegida.current = c.id;
                      setEligiendo(false);
                    }}
                  >
                    <IconoCategoria valor={c.icono} />
                    <span className="categoria-nombre">{c.nombre}</span>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </Hoja>
    </div>
  );
}

/** Fuera del mes elegido el día necesita su mes, y su año si no es el actual: "28 oct" o "28 oct 2025". */
function fechaConAño(fecha: string): string {
  const año = fecha.slice(0, 4);
  return año === hoy().slice(0, 4) ? fechaCorta(fecha) : `${fechaCorta(fecha)} ${año}`;
}
