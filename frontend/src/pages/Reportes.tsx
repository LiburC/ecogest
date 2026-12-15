import { useEffect, useMemo, useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { api, mensajeError } from '../api';
import type { Material, Reporte } from '../api';
import { aISO, bs, cantidadTexto, fechaCorta, hoyISO, pct } from '../formato';
import { useTienda } from '../useTienda';
import VistaPreviaPdf from '../VistaPreviaPdf';
import { IconoOjo } from '../iconos';

const colores = ['#059669', '#0ea5e9', '#f59e0b', '#84cc16', '#ec4899', '#8b5cf6', '#14b8a6', '#f97316'];

function inicioMes() {
  const d = new Date();
  return aISO(new Date(d.getFullYear(), d.getMonth(), 1));
}

function inicioSemana() {
  const d = new Date();
  const dia = (d.getDay() + 6) % 7; // lunes = 0
  d.setDate(d.getDate() - dia);
  return aISO(d);
}

export default function Reportes() {
  const { tienda } = useTienda();
  const [materiales, setMateriales] = useState<Material[]>([]);
  const [desde, setDesde] = useState(inicioMes());
  const [hasta, setHasta] = useState(hoyISO());
  const [materialId, setMaterialId] = useState('');
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [verPrevia, setVerPrevia] = useState(false);

  useEffect(() => {
    api.get<Material[]>('/materiales', { params: { todos: true } }).then((r) => setMateriales(r.data));
  }, []);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError('');
    api
      .get<Reporte>('/ventas/reporte', {
        params: {
          desde: desde || undefined,
          hasta: hasta || undefined,
          materialId: materialId || undefined,
        },
      })
      .then((r) => {
        if (!cancelado) setReporte(r.data);
      })
      .catch((e) => {
        if (!cancelado) {
          setReporte(null);
          setError(mensajeError(e));
        }
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [desde, hasta, materialId]);

  const rango = (d: string, h: string) => {
    setDesde(d);
    setHasta(h);
  };

  const nombreMaterial = materiales.find((m) => String(m.id) === materialId)?.nombre;
  const duena = tienda?.duena;
  const opcionesPdf = useMemo(() => ({ material: nombreMaterial, duena }), [nombreMaterial, duena]);
  const t = reporte?.totales;
  const vacio = !!reporte && reporte.ventas.length === 0;

  const botonRango =
    'rounded-full border border-emerald-300 bg-white px-3 py-1 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100';

  return (
    <div>
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-linear-to-r from-teal-600 to-emerald-500 p-6 text-white shadow-lg md:p-8">
        <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">Reportes de ventas y ganancias</h1>
            <p className="mt-2 text-emerald-50">
              Mira cuánto invertiste, cuánto vendiste y cuánto ganaste. Antes de descargarlo puedes ver cómo quedará el PDF.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              disabled={!reporte || vacio}
              onClick={() => setVerPrevia(true)}
              className="flex items-center gap-2 rounded-full bg-white px-5 py-2 font-bold text-emerald-800 shadow-md transition hover:-translate-y-0.5 hover:bg-lime-200 disabled:opacity-50"
            >
              <IconoOjo className="h-5 w-5" />
              Ver reporte en PDF
            </button>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="mb-6 rounded-3xl border border-white bg-white/80 p-5 shadow-lg backdrop-blur">
        <div className="mb-4 flex flex-wrap gap-2">
          <button className={botonRango} onClick={() => rango(hoyISO(), hoyISO())}>Hoy</button>
          <button className={botonRango} onClick={() => rango(inicioSemana(), hoyISO())}>Esta semana</button>
          <button className={botonRango} onClick={() => rango(inicioMes(), hoyISO())}>Este mes</button>
          <button className={botonRango} onClick={() => rango(`${new Date().getFullYear()}-01-01`, hoyISO())}>Este año</button>
          <button className={botonRango} onClick={() => rango('', '')}>Todo</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-semibold">Desde</label>
            <input type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} className="w-full rounded-xl border p-3" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">Hasta</label>
            <input type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} className="w-full rounded-xl border p-3" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">Material</label>
            <select value={materialId} onChange={(e) => setMaterialId(e.target.value)} className="w-full rounded-xl border p-3">
              <option value="">Todos los materiales</option>
              {materiales.map((m) => (
                <option key={m.id} value={m.id}>{m.nombre}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && <p className="mb-4 rounded-2xl bg-red-100 p-3 font-medium text-red-700">{error}</p>}
      {cargando && !reporte && <p className="text-gray-500">Cargando...</p>}

      {reporte && t && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tarjeta titulo="Invertido (compra)" valor={bs(t.costo)} fondo="from-sky-400 to-indigo-500" />
            <Tarjeta titulo="Vendido" valor={bs(t.ingreso)} fondo="from-amber-300 to-orange-400" />
            <Tarjeta
              titulo="Ganancia"
              valor={bs(t.ganancia)}
              fondo={t.ganancia < 0 ? 'from-rose-500 to-red-600' : 'from-emerald-500 to-teal-600'}
              pie={`${pct(t.porcentaje)} sobre lo invertido`}
            />
            <Tarjeta titulo="Ventas registradas" valor={String(t.ventas)} fondo="from-violet-400 to-purple-500" />
          </div>

          {vacio ? (
            <p className="rounded-2xl bg-yellow-50 p-4 text-yellow-900">
              No hay ventas en este periodo. Cambia las fechas o registra ventas en la sección “Ventas”.
            </p>
          ) : (
            <>
              <div className="mb-6 rounded-3xl border border-white bg-white/80 p-6 shadow-lg backdrop-blur">
                <h2 className="mb-4 text-xl font-bold text-emerald-800">Ganancia por material</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reporte.porMaterial.map((m) => ({ nombre: m.material, ganancia: m.ganancia }))}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="nombre" />
                      <YAxis />
                      <Tooltip formatter={(v) => bs(Number(v))} />
                      <Bar dataKey="ganancia" radius={[10, 10, 0, 0]}>
                        {reporte.porMaterial.map((_, i) => (
                          <Cell key={i} fill={colores[i % colores.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <h2 className="mb-2 text-xl font-bold text-emerald-800">Resumen por material</h2>
              <div className="mb-6 overflow-x-auto rounded-2xl bg-white shadow">
                <table className="w-full text-left text-sm">
                  <thead className="bg-emerald-700 text-white">
                    <tr>
                      <th className="p-3">Material</th>
                      <th className="p-3 text-right">Cantidad</th>
                      <th className="p-3 text-right">Ventas</th>
                      <th className="p-3 text-right">Invertido</th>
                      <th className="p-3 text-right">Vendido</th>
                      <th className="p-3 text-right">Ganancia</th>
                      <th className="p-3 text-right">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reporte.porMaterial.map((m) => (
                      <tr key={m.materialId} className="border-t">
                        <td className="p-3 font-medium">{m.material}</td>
                        <td className="p-3 text-right">{cantidadTexto(m.cantidad, m.unidad)}</td>
                        <td className="p-3 text-right">{m.ventas}</td>
                        <td className="p-3 text-right">{bs(m.costo)}</td>
                        <td className="p-3 text-right">{bs(m.ingreso)}</td>
                        <td className={`p-3 text-right font-bold ${m.ganancia < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{bs(m.ganancia)}</td>
                        <td className="p-3 text-right">{pct(m.porcentaje)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 bg-emerald-50 font-bold">
                    <tr>
                      <td className="p-3">TOTAL</td>
                      <td className="p-3" />
                      <td className="p-3 text-right">{t.ventas}</td>
                      <td className="p-3 text-right">{bs(t.costo)}</td>
                      <td className="p-3 text-right">{bs(t.ingreso)}</td>
                      <td className="p-3 text-right">{bs(t.ganancia)}</td>
                      <td className="p-3 text-right">{pct(t.porcentaje)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <h2 className="mb-2 text-xl font-bold text-emerald-800">Detalle de ventas</h2>
              <div className="overflow-x-auto rounded-2xl bg-white shadow">
                <table className="w-full text-left text-sm">
                  <thead className="bg-emerald-700 text-white">
                    <tr>
                      <th className="p-3">Fecha</th>
                      <th className="p-3">Material</th>
                      <th className="p-3 text-right">Cantidad</th>
                      <th className="p-3 text-right">Compra</th>
                      <th className="p-3 text-right">Venta</th>
                      <th className="p-3 text-right">Invertido</th>
                      <th className="p-3 text-right">Vendido</th>
                      <th className="p-3 text-right">Ganancia</th>
                      <th className="p-3">Comprador</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reporte.ventas.map((v) => (
                      <tr key={v.id} className="border-t">
                        <td className="p-3">{fechaCorta(v.fecha)}</td>
                        <td className="p-3">{v.material}</td>
                        <td className="p-3 text-right">{cantidadTexto(v.cantidad, v.unidad)}</td>
                        <td className="p-3 text-right">{bs(v.precioCompra)}</td>
                        <td className="p-3 text-right">{bs(v.precioVenta)}</td>
                        <td className="p-3 text-right">{bs(v.costoTotal)}</td>
                        <td className="p-3 text-right">{bs(v.ventaTotal)}</td>
                        <td className={`p-3 text-right font-bold ${v.ganancia < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{bs(v.ganancia)}</td>
                        <td className="p-3">{v.cliente ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {verPrevia && reporte && (
        <VistaPreviaPdf reporte={reporte} opciones={opcionesPdf} onCerrar={() => setVerPrevia(false)} />
      )}
    </div>
  );
}

function Tarjeta({ titulo, valor, fondo, pie }: { titulo: string; valor: string; fondo: string; pie?: string }) {
  return (
    <div className={`rounded-3xl bg-linear-to-br ${fondo} p-5 text-white shadow-lg`}>
      <p className="text-sm opacity-90">{titulo}</p>
      <p className="mt-1 text-3xl font-extrabold">{valor}</p>
      {pie && <p className="mt-1 text-xs opacity-90">{pie}</p>}
    </div>
  );
}
