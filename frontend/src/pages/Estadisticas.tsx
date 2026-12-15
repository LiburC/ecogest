import { useEffect, useMemo, useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { api, mensajeError } from '../api';
import type { Reporte } from '../api';
import { bs, cantidadTexto, pct } from '../formato';
import {
  PERIODOS, mejorDia, participacion, rangoDe, rankingPorVentas, rentabilidad, serieDiaria,
} from '../estadisticas';
import type { Periodo } from '../estadisticas';

const colores = ['#059669', '#0ea5e9', '#f59e0b', '#84cc16', '#ec4899', '#8b5cf6', '#14b8a6', '#f97316'];
const fondosPodio = [
  'from-amber-300 to-yellow-500',
  'from-slate-300 to-slate-500',
  'from-orange-300 to-amber-600',
];

/** Estadísticas del negocio. Solo las ve el administrador (ver Protegida en App.tsx). */
export default function Estadisticas() {
  const [periodo, setPeriodo] = useState<Periodo>('mes');
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError('');
    const { desde, hasta } = rangoDe(periodo);
    api
      .get<Reporte>('/ventas/reporte', { params: { desde, hasta } })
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
  }, [periodo]);

  const ranking = useMemo(() => (reporte ? rankingPorVentas(reporte) : []), [reporte]);
  const porciones = useMemo(() => (reporte ? participacion(reporte) : []), [reporte]);
  const serie = useMemo(() => (reporte ? serieDiaria(reporte) : []), [reporte]);
  const margenes = useMemo(() => (reporte ? rentabilidad(reporte) : []), [reporte]);
  const mejor = useMemo(() => (reporte ? mejorDia(reporte) : null), [reporte]);

  const t = reporte?.totales;
  const vacio = !!reporte && reporte.ventas.length === 0;
  const maximo = ranking[0]?.ingreso || 1;

  return (
    <div>
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-linear-to-r from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-lg md:p-8">
        <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/15" />
        <h1 className="relative text-3xl font-extrabold">Estadísticas del negocio</h1>
        <p className="relative mt-2 text-violet-100">
          Qué materiales se venden más, cuánto aporta cada uno y cómo evolucionan tus ganancias.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {PERIODOS.map((p) => (
          <button
            key={p.clave}
            onClick={() => setPeriodo(p.clave)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              periodo === p.clave
                ? 'bg-linear-to-r from-indigo-500 to-violet-500 text-white shadow-md'
                : 'border border-violet-300 bg-white text-violet-800 hover:bg-violet-50'
            }`}
          >
            {p.texto}
          </button>
        ))}
      </div>

      {error && <p className="mb-4 rounded-2xl bg-red-100 p-3 font-medium text-red-700">{error}</p>}
      {cargando && !reporte && <p className="text-gray-500">Cargando...</p>}

      {reporte && t && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tarjeta titulo="Vendido" valor={bs(t.ingreso)} fondo="from-amber-300 to-orange-400" />
            <Tarjeta
              titulo="Ganancia"
              valor={bs(t.ganancia)}
              fondo={t.ganancia < 0 ? 'from-rose-500 to-red-600' : 'from-emerald-500 to-teal-600'}
              pie={`${pct(t.porcentaje)} sobre lo invertido`}
            />
            <Tarjeta titulo="Ventas registradas" valor={String(t.ventas)} fondo="from-violet-400 to-purple-500" />
            <Tarjeta
              titulo="Mejor día"
              valor={mejor ? bs(mejor.ingreso) : '-'}
              fondo="from-sky-400 to-indigo-500"
              pie={mejor ? `el ${mejor.etiqueta}` : 'sin ventas aún'}
            />
          </div>

          {vacio ? (
            <p className="rounded-2xl bg-yellow-50 p-4 text-yellow-900">
              No hay ventas en este periodo. Registra ventas en la sección “Ventas” o elige otro periodo.
            </p>
          ) : (
            <>
              <h2 className="mb-3 text-xl font-bold text-violet-900">Materiales más vendidos</h2>
              <div className="mb-6 grid gap-4 md:grid-cols-3">
                {ranking.slice(0, 3).map((m, i) => (
                  <div
                    key={m.materialId}
                    className={`rounded-3xl bg-linear-to-br ${fondosPodio[i]} p-6 text-center text-white shadow-xl ${
                      i === 0 ? 'md:-translate-y-2' : ''
                    }`}
                  >
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/30 text-2xl font-extrabold">
                      {i + 1}
                    </div>
                    <h3 className="mt-2 text-xl font-bold">{m.material}</h3>
                    <p className="mt-1 text-3xl font-extrabold">{bs(m.ingreso)}</p>
                    <p className="text-sm opacity-90">{cantidadTexto(m.cantidad, m.unidad)} en {m.ventas} ventas</p>
                  </div>
                ))}
              </div>

              <div className="mb-6 rounded-3xl border border-white bg-white/80 p-6 shadow-lg backdrop-blur">
                <h2 className="mb-4 text-xl font-bold text-violet-900">Ranking completo</h2>
                <div className="space-y-3">
                  {ranking.map((m, i) => (
                    <div key={m.materialId} className="flex items-center gap-3">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                        style={{ backgroundColor: colores[i % colores.length] }}
                      >
                        {i + 1}
                      </span>
                      <span className="w-28 shrink-0 truncate text-sm font-medium sm:w-40">{m.material}</span>
                      <div className="h-4 flex-1 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-4 rounded-full"
                          style={{ width: `${(m.ingreso / maximo) * 100}%`, backgroundColor: colores[i % colores.length] }}
                        />
                      </div>
                      <span className="w-24 shrink-0 text-right text-sm font-bold">{bs(m.ingreso)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mb-6 grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-white bg-white/80 p-6 shadow-lg backdrop-blur">
                  <h2 className="mb-1 text-xl font-bold text-violet-900">Qué aporta cada material</h2>
                  <p className="mb-2 text-sm text-gray-500">Porcentaje del dinero vendido.</p>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={porciones} dataKey="valor" nameKey="nombre" innerRadius="50%" outerRadius="80%" paddingAngle={2}>
                          {porciones.map((_, i) => (
                            <Cell key={i} fill={colores[i % colores.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => bs(Number(v))} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="mt-2 grid grid-cols-2 gap-x-4 text-sm text-gray-700">
                    {porciones.map((p, i) => (
                      <li key={p.nombre} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: colores[i % colores.length] }} />
                          {p.nombre}
                        </span>
                        <b>{pct(p.porcentaje)}</b>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-3xl border border-white bg-white/80 p-6 shadow-lg backdrop-blur">
                  <h2 className="mb-1 text-xl font-bold text-violet-900">Rentabilidad por material</h2>
                  <p className="mb-2 text-sm text-gray-500">Cuánto ganas por cada Bs que inviertes.</p>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={margenes}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="nombre" />
                        <YAxis unit=" %" />
                        <Tooltip formatter={(v) => pct(Number(v))} />
                        <Bar dataKey="margen" name="Ganancia sobre lo invertido" radius={[10, 10, 0, 0]}>
                          {margenes.map((m, i) => (
                            <Cell key={i} fill={m.margen < 0 ? '#dc2626' : colores[i % colores.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-white bg-white/80 p-6 shadow-lg backdrop-blur">
                <h2 className="mb-1 text-xl font-bold text-violet-900">Evolución día por día</h2>
                <p className="mb-2 text-sm text-gray-500">Dinero vendido y ganancia de cada día.</p>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={serie}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="etiqueta" />
                      <YAxis />
                      <Tooltip formatter={(v) => bs(Number(v))} />
                      <Legend />
                      <Line type="monotone" dataKey="ingreso" name="Vendido" stroke="#f59e0b" strokeWidth={3} dot />
                      <Line type="monotone" dataKey="ganancia" name="Ganancia" stroke="#059669" strokeWidth={3} dot />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </>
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
