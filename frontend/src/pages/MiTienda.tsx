import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, mensajeError } from '../api';
import type { Tienda } from '../api';
import { EVENTO_TIENDA } from '../useTienda';

export default function MiTienda() {
  const [duena, setDuena] = useState('');
  const [telefono, setTelefono] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [proximaApertura, setProximaApertura] = useState('');
  const [cargado, setCargado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    api
      .get<Tienda>('/tienda')
      .then(({ data }) => {
        setDuena(data.duena);
        setTelefono(data.telefono);
        setAbierto(data.abierto);
        setProximaApertura(data.proximaApertura ?? '');
        setCargado(true);
      })
      .catch((e) => setError(mensajeError(e)));
  }, []);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setAviso('');
    setGuardando(true);
    try {
      await api.put('/tienda', {
        duena: duena.trim(),
        telefono,
        abierto,
        // Si la tienda está abierta, no tiene sentido guardar "próxima apertura".
        proximaApertura: abierto ? '' : proximaApertura.trim(),
      });
      // Avisa a la barra superior para que se actualice al instante.
      window.dispatchEvent(new Event(EVENTO_TIENDA));
      setAviso('Datos guardados. Ya se ven así para los usuarios.');
      setTimeout(() => setAviso(''), 4000);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-linear-to-r from-emerald-600 to-teal-500 p-6 text-white shadow-lg md:p-8">
        <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
        <h1 className="relative text-3xl font-extrabold">Datos de mi tienda</h1>
        <p className="relative mt-2 text-emerald-50">
          Cambia aquí tu nombre, tu celular y si la tienda está abierta o cerrada. Los usuarios lo
          ven en la barra de arriba y en el simulador.
        </p>
      </div>

      {aviso && <p className="mb-4 rounded-2xl bg-emerald-100 p-3 font-medium text-emerald-800">{aviso}</p>}
      {error && <p className="mb-4 rounded-2xl bg-red-100 p-3 font-medium text-red-700">{error}</p>}

      {cargado && (
        <form onSubmit={guardar} className="rounded-3xl border border-white bg-white/80 p-6 shadow-lg backdrop-blur">
          <label className="mb-2 block text-sm font-semibold">Estado de la tienda</label>
          <div className="mb-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAbierto(true)}
              className={`rounded-2xl border-2 p-4 text-lg font-bold transition ${
                abierto
                  ? 'border-emerald-500 bg-emerald-500 text-white shadow-md'
                  : 'border-gray-200 hover:bg-emerald-50'
              }`}
            >
              Abierta
            </button>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              className={`rounded-2xl border-2 p-4 text-lg font-bold transition ${
                !abierto
                  ? 'border-red-500 bg-red-500 text-white shadow-md'
                  : 'border-gray-200 hover:bg-red-50'
              }`}
            >
              Cerrada
            </button>
          </div>

          {!abierto && (
            <div className="mb-5">
              <label className="mb-1 block text-sm font-semibold">
                ¿Cuándo vuelve a abrir? <span className="font-normal text-gray-500">(opcional)</span>
              </label>
              <input
                maxLength={120}
                placeholder="Ej: Mañana a las 8:00"
                value={proximaApertura}
                onChange={(e) => setProximaApertura(e.target.value)}
                className="w-full rounded-xl border p-3"
              />
            </div>
          )}

          <label className="mb-1 block text-sm font-semibold">Nombre de la dueña</label>
          <input
            required
            maxLength={80}
            value={duena}
            onChange={(e) => setDuena(e.target.value)}
            className="mb-5 w-full rounded-xl border p-3"
          />

          <label className="mb-1 block text-sm font-semibold">Número de celular</label>
          <input
            required
            inputMode="numeric"
            maxLength={12}
            placeholder="Ej: 76518221"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
            className="w-full rounded-xl border p-3"
          />
          <p className="mb-5 mt-1 text-xs text-gray-500">Solo números, de 7 a 12 dígitos.</p>

          <div className="mb-5 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
            <b>Así lo verán los usuarios:</b>
            <p className="mt-1">
              {abierto
                ? 'Tienda abierta'
                : `Tienda cerrada${proximaApertura.trim() ? ` · Abrirá: ${proximaApertura.trim()}` : ''}`}
            </p>
            <p>
              Llamar a {duena || '...'}: {telefono || '...'}
            </p>
          </div>

          <button
            disabled={guardando}
            className="w-full rounded-full bg-linear-to-r from-emerald-500 to-teal-500 p-3 font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60"
          >
            {guardando ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </form>
      )}
    </div>
  );
}