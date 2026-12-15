import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, mensajeError } from '../api';
import type { Material, Venta } from '../api';
import { bs, cantidadTexto, fechaCorta, hoyISO, pct, redondear } from '../formato';
import { ImagenMaterial } from '../materialUi';

export default function Ventas() {
  const [materiales, setMateriales] = useState<Material[]>([]);
  const [ventas, setVentas] = useState<Venta[]>([]);

  const [materialId, setMaterialId] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [precioCompra, setPrecioCompra] = useState('');
  const [precioVenta, setPrecioVenta] = useState('');
  const [fecha, setFecha] = useState(hoyISO());
  const [cliente, setCliente] = useState('');
  const [nota, setNota] = useState('');

  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [anular, setAnular] = useState<Venta | null>(null);

  const mostrarAviso = (texto: string) => {
    setAviso(texto);
    setTimeout(() => setAviso(''), 3000);
  };

  const cargarVentas = useCallback(async () => {
    try {
      const { data } = await api.get<Venta[]>('/ventas', {
        params: { limite: 15, incluirAnuladas: true },
      });
      setVentas(data);
    } catch (err) {
      setError(mensajeError(err));
    }
  }, []);

  useEffect(() => {
    api.get<Material[]>('/materiales').then((r) => setMateriales(r.data));
    void cargarVentas();
  }, [cargarVentas]);

  const indice = materiales.findIndex((m) => String(m.id) === materialId);
  const seleccionado = indice >= 0 ? materiales[indice] : undefined;
  const unidad = seleccionado?.unidad ?? 'kg';

  const elegirMaterial = (id: string) => {
    setMaterialId(id);
    const m = materiales.find((x) => String(x.id) === id);
    // Por defecto el precio de compra es el que la tienda le paga a la gente.
    setPrecioCompra(m ? String(m.precio) : '');
  };

  // Cálculo en vivo
  const c = Number(cantidad) || 0;
  const pc = Number(precioCompra) || 0;
  const pv = Number(precioVenta) || 0;
  const costo = redondear(c * pc);
  const venta = redondear(c * pv);
  const ganancia = redondear(venta - costo);
  const porUnidad = redondear(pv - pc);
  const porcentaje = costo > 0 ? (ganancia / costo) * 100 : 0;
  const listo = !!seleccionado && c > 0 && precioVenta !== '';
  const hayPerdida = listo && ganancia < 0;

  const registrar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setGuardando(true);
    try {
      await api.post('/ventas', {
        materialId: Number(materialId),
        cantidad: Number(cantidad),
        precioCompra: Number(precioCompra),
        precioVenta: Number(precioVenta),
        fecha,
        cliente: cliente.trim() || undefined,
        nota: nota.trim() || undefined,
      });
      mostrarAviso(`Venta registrada. Ganancia: ${bs(ganancia)}`);
      setCantidad('');
      setCliente('');
      setNota('');
      await cargarVentas();
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  const confirmarAnular = async () => {
    if (!anular) return;
    try {
      await api.delete(`/ventas/${anular.id}`);
      mostrarAviso('Venta anulada (ya no cuenta en los reportes)');
      await cargarVentas();
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setAnular(null);
    }
  };

  const restaurar = async (v: Venta) => {
    try {
      await api.patch(`/ventas/${v.id}/restaurar`);
      mostrarAviso('Venta restaurada');
      await cargarVentas();
    } catch (err) {
      setError(mensajeError(err));
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-linear-to-r from-emerald-600 to-teal-500 p-6 text-white shadow-lg md:p-8">
        <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">Registrar ventas</h1>
            <p className="mt-2 max-w-2xl text-emerald-50">
              Elige el material, cuánto vendes y a qué precio. Te mostramos cuánto ganas, y todo
              queda guardado para los reportes.
            </p>
          </div>
          <Link
            to="/reportes"
            className="rounded-full bg-white px-5 py-2 font-bold text-emerald-800 shadow-md transition hover:-translate-y-0.5 hover:bg-lime-200"
          >
            Ver reportes
          </Link>
        </div>
      </div>

      {aviso && (
        <p className="mb-4 rounded-2xl bg-emerald-100 p-3 font-medium text-emerald-800">{aviso}</p>
      )}

      <div className="grid items-start gap-6 md:grid-cols-2">
        <form
          onSubmit={registrar}
          className="rounded-3xl border border-white bg-white/80 p-6 shadow-lg backdrop-blur"
        >
          <label className="mb-1 block text-sm font-semibold">1. ¿Qué material vendes?</label>
          <select
            required
            value={materialId}
            onChange={(e) => elegirMaterial(e.target.value)}
            className="mb-4 w-full rounded-xl border p-3"
          >
            <option value="">Selecciona un material...</option>
            {materiales.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre} (compra: Bs {Number(m.precio).toFixed(2)} / {m.unidad})
              </option>
            ))}
          </select>

          {seleccionado && (
            <div className="mb-4 flex items-center gap-3 overflow-hidden rounded-2xl border border-emerald-100 bg-emerald-50 p-2">
              <ImagenMaterial
                material={seleccionado}
                indice={indice}
                className="h-16 w-16 shrink-0 rounded-xl"
              />
              <p className="text-sm text-emerald-900">
                <b>{seleccionado.nombre}</b>
                <br />
                Se vende por {seleccionado.unidad}
              </p>
            </div>
          )}

          <label className="mb-1 block text-sm font-semibold">
            2. {unidad === 'unidad' ? '¿Cuántas unidades vendes?' : '¿Cuántos kg vendes?'}
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            className="mb-4 w-full rounded-xl border p-3"
          />

          <div className="mb-4 grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-semibold">Compraste a (Bs)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={precioCompra}
                onChange={(e) => setPrecioCompra(e.target.value)}
                className="w-full rounded-xl border p-3"
              />
              <p className="mt-1 text-xs text-gray-500">Puedes cambiarlo si pagaste otro precio.</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Vendes a (Bs)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                placeholder="Ej: 2.30"
                value={precioVenta}
                onChange={(e) => setPrecioVenta(e.target.value)}
                className="w-full rounded-xl border-2 border-emerald-400 p-3"
              />
              <p className="mt-1 text-xs text-gray-500">Precio por {unidad}.</p>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-semibold">Fecha de la venta</label>
              <input
                type="date"
                required
                max={hoyISO()}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full rounded-xl border p-3"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Comprador <span className="font-normal text-gray-500">(opcional)</span>
              </label>
              <input
                maxLength={100}
                placeholder="Ej: Recicladora X"
                value={cliente}
                onChange={(e) => setCliente(e.target.value)}
                className="w-full rounded-xl border p-3"
              />
            </div>
          </div>

          <label className="mb-1 block text-sm font-semibold">
            Nota <span className="font-normal text-gray-500">(opcional)</span>
          </label>
          <input
            maxLength={500}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            className="mb-4 w-full rounded-xl border p-3"
          />

          {error && <p className="mb-4 rounded-xl bg-red-100 p-3 text-sm text-red-700">{error}</p>}
          <button
            disabled={guardando}
            className="w-full rounded-full bg-linear-to-r from-emerald-500 to-teal-500 p-3 font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60"
          >
            {guardando ? 'Guardando...' : 'Registrar venta'}
          </button>
        </form>

        <div className="flex flex-col gap-4">
          {listo ? (
            <div className="overflow-hidden rounded-3xl bg-white shadow-xl">
              <div
                className={`p-6 text-center text-white ${
                  hayPerdida
                    ? 'bg-linear-to-br from-rose-500 to-red-600'
                    : 'bg-linear-to-br from-emerald-500 to-teal-600'
                }`}
              >
                <p className="text-sm opacity-90">{hayPerdida ? 'Tendrías una pérdida de' : 'Tu ganancia sería'}</p>
                <p className="mt-2 text-5xl font-extrabold">{bs(ganancia)}</p>
                <p className="mt-3 text-sm opacity-90">
                  por {cantidadTexto(c, unidad)} de {seleccionado.nombre}
                </p>
              </div>
              <div className="divide-y p-2 text-sm">
                <Fila texto="Invertiste (compra)" valor={bs(costo)} />
                <Fila texto="Cobrarás (venta)" valor={bs(venta)} />
                <Fila texto={`Ganancia por ${unidad}`} valor={bs(porUnidad)} />
                <Fila texto="% de ganancia sobre lo invertido" valor={pct(porcentaje)} />
              </div>
              {hayPerdida && (
                <p className="m-3 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
                  Atención: estás vendiendo por debajo de lo que pagaste. Revisa el precio.
                </p>
              )}
            </div>
          ) : (
            <div className="flex min-h-48 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-emerald-300 bg-white/50 p-6 text-center text-emerald-700">
              Aquí verás cuánto ganas cuando completes el material, la cantidad y el precio de venta.
            </div>
          )}
        </div>
      </div>

      <div className="mt-10">
        <h2 className="mb-3 text-xl font-bold text-emerald-800">Últimas ventas registradas</h2>
        {ventas.length === 0 ? (
          <p className="text-gray-500">Todavía no registraste ventas.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl bg-white shadow">
            <table className="w-full text-left text-sm">
              <thead className="bg-emerald-700 text-white">
                <tr>
                  <th className="p-3">Fecha</th>
                  <th className="p-3">Material</th>
                  <th className="p-3 text-right">Cantidad</th>
                  <th className="p-3 text-right">Compra</th>
                  <th className="p-3 text-right">Venta</th>
                  <th className="p-3 text-right">Ganancia</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {ventas.map((v) => (
                  <tr key={v.id} className={`border-t ${v.anulada ? 'bg-gray-50 text-gray-400 line-through' : ''}`}>
                    <td className="p-3">{fechaCorta(v.fecha)}</td>
                    <td className="p-3">
                      {v.material}
                      {v.cliente && <span className="block text-xs text-gray-500">{v.cliente}</span>}
                    </td>
                    <td className="p-3 text-right">{cantidadTexto(v.cantidad, v.unidad)}</td>
                    <td className="p-3 text-right">{bs(v.precioCompra)}</td>
                    <td className="p-3 text-right">{bs(v.precioVenta)}</td>
                    <td
                      className={`p-3 text-right font-bold ${
                        v.anulada ? '' : v.ganancia < 0 ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {bs(v.ganancia)}
                    </td>
                    <td className="p-3 text-right no-underline">
                      {v.anulada ? (
                        <button
                          onClick={() => void restaurar(v)}
                          className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-white no-underline"
                        >
                          Restaurar
                        </button>
                      ) : (
                        <button
                          onClick={() => setAnular(v)}
                          className="rounded-full bg-red-500 px-3 py-1 text-xs font-semibold text-white"
                        >
                          Anular
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {anular && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <h2 className="mt-2 text-xl font-extrabold">¿Anular esta venta?</h2>
            <p className="mt-2 text-sm text-gray-600">
              {cantidadTexto(anular.cantidad, anular.unidad)} de {anular.material} del{' '}
              {fechaCorta(anular.fecha)}. Dejará de contar en los reportes, pero puedes restaurarla.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setAnular(null)}
                className="flex-1 rounded-full border px-4 py-2 font-semibold transition hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={() => void confirmarAnular()}
                className="flex-1 rounded-full bg-linear-to-r from-rose-500 to-red-500 px-4 py-2 font-bold text-white shadow-md"
              >
                Sí, anular
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Fila({ texto, valor }: { texto: string; valor: string }) {
  return (
    <div className="flex items-center justify-between p-3">
      <span className="text-gray-600">{texto}</span>
      <b>{valor}</b>
    </div>
  );
}
