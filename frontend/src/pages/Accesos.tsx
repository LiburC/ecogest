import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, mensajeError } from '../api';
import type { LogAcceso } from '../api';
import { IconoRefrescar } from '../iconos';

const EVENTOS: Record<string, { texto: string; clase: string }> = {
  ingreso: { texto: 'Ingreso', clase: 'bg-emerald-100 text-emerald-800' },
  salida: { texto: 'Salida', clase: 'bg-slate-200 text-slate-700' },
  ingreso_fallido: { texto: 'Ingreso fallido', clase: 'bg-red-100 text-red-700' },
  ingreso_bloqueado: { texto: 'Cuenta bloqueada', clase: 'bg-orange-100 text-orange-800' },
  captcha_fallido: { texto: 'CAPTCHA fallido', clase: 'bg-yellow-100 text-yellow-800' },
};

export default function Accesos() {
  const [logs, setLogs] = useState<LogAcceso[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [evento, setEvento] = useState('');
  const [buscar, setBuscar] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const { data } = await api.get<LogAcceso[]>('/logs', { params: { limite: 300 } });
      setLogs(data);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const filtrados = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return logs.filter(
      (l) =>
        (!evento || l.evento === evento) &&
        (!q || l.email.toLowerCase().includes(q)),
    );
  }, [logs, evento, buscar]);

  return (
    <div>
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-linear-to-r from-slate-700 to-emerald-700 p-6 text-white shadow-lg md:p-8">
        <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
        <h1 className="relative text-3xl font-extrabold">Registro de accesos</h1>
        <p className="relative mt-2 text-emerald-50">
          Quién entró y salió del sistema, y cuándo. (La IP y el navegador también se guardan en la base de datos.)
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          placeholder="Buscar por correo"
          className="w-full rounded-full border bg-white/80 px-4 py-2 sm:w-64"
        />
        <select
          value={evento}
          onChange={(e) => setEvento(e.target.value)}
          className="rounded-full border bg-white/80 px-4 py-2"
        >
          <option value="">Todos los eventos</option>
          {Object.entries(EVENTOS).map(([clave, { texto }]) => (
            <option key={clave} value={clave}>
              {texto}
            </option>
          ))}
        </select>
        <button
          onClick={() => void cargar()}
          className="flex items-center gap-2 rounded-full bg-linear-to-r from-emerald-500 to-teal-500 px-4 py-2 font-semibold text-white shadow-md transition hover:-translate-y-0.5"
        >
          <IconoRefrescar className="h-4 w-4" />
          Actualizar
        </button>
        <span className="text-sm text-gray-600">{filtrados.length} registros</span>
      </div>

      {error && <p className="mb-4 rounded-2xl bg-red-100 p-3 font-medium text-red-700">{error}</p>}

      <div className="overflow-x-auto rounded-3xl border border-white bg-white/80 shadow-lg backdrop-blur">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="bg-emerald-700 text-white">
            <tr>
              <th className="p-3">Fecha y hora</th>
              <th className="p-3">Usuario</th>
              <th className="p-3">Evento</th>
            </tr>
          </thead>
          <tbody>
            {cargando && (
              <tr>
                <td colSpan={3} className="p-6 text-center text-gray-500">
                  Cargando...
                </td>
              </tr>
            )}
            {!cargando && filtrados.length === 0 && (
              <tr>
                <td colSpan={3} className="p-6 text-center text-gray-500">
                  No hay registros para mostrar.
                </td>
              </tr>
            )}
            {filtrados.map((l) => {
              const e = EVENTOS[l.evento] ?? { texto: l.evento, clase: 'bg-gray-100 text-gray-700' };
              return (
                <tr key={l.id} className="border-t">
                  <td className="whitespace-nowrap p-3">{new Date(l.fecha).toLocaleString('es-BO')}</td>
                  <td className="p-3">{l.email}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${e.clase}`}>
                      {e.texto}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
