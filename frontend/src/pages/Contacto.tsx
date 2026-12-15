import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, getUsuario, mensajeError } from '../api';
import type { Tienda } from '../api';
import { EVENTO_TIENDA, useTienda } from '../useTienda';

function PanelAdmin() {
  const [form, setForm] = useState({
    duena: '',
    telefono: '',
    abierto: false,
    proximaApertura: '',
  });
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<Tienda>('/tienda').then(({ data }) =>
      setForm({
        duena: data.duena,
        telefono: data.telefono,
        abierto: data.abierto,
        proximaApertura: data.proximaApertura ?? '',
      }),
    );
  }, []);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setMensaje('');
    setError('');
    try {
      await api.put('/tienda', form);
      window.dispatchEvent(new Event(EVENTO_TIENDA));
      setMensaje('Cambios guardados. Ya se ven en el menú superior.');
    } catch (err) {
      setError(mensajeError(err));
    }
  };

  return (
    <form onSubmit={guardar} className="mt-8 rounded-xl bg-white p-6 shadow">
      <h2 className="mb-4 text-xl font-bold text-emerald-800">Administrar tienda</h2>

      <label className="mb-1 block text-sm font-medium">Nombre de la dueña</label>
      <input required value={form.duena} onChange={(e) => setForm({ ...form, duena: e.target.value })} className="mb-4 w-full rounded border p-2" />

      <label className="mb-1 block text-sm font-medium">Número de celular</label>
      <input required inputMode="numeric" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} className="mb-4 w-full rounded border p-2" />

      <label className="mb-1 block text-sm font-medium">Estado de la tienda</label>
      <div className="mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => setForm({ ...form, abierto: true })}
          className={`flex-1 rounded border p-2 font-medium ${form.abierto ? 'border-emerald-600 bg-emerald-600 text-white' : ''}`}
        >
          Abierta
        </button>
        <button
          type="button"
          onClick={() => setForm({ ...form, abierto: false })}
          className={`flex-1 rounded border p-2 font-medium ${!form.abierto ? 'border-red-600 bg-red-600 text-white' : ''}`}
        >
          Cerrada
        </button>
      </div>

      {!form.abierto && (
        <>
          <label className="mb-1 block text-sm font-medium">¿Cuándo abrirá?</label>
          <input
            placeholder="Ej: Mañana a las 8:00"
            value={form.proximaApertura}
            onChange={(e) => setForm({ ...form, proximaApertura: e.target.value })}
            className="mb-4 w-full rounded border p-2"
          />
        </>
      )}

      {error && <p className="mb-4 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      {mensaje && <p className="mb-4 rounded bg-emerald-100 p-2 text-sm text-emerald-800">{mensaje}</p>}

      <button className="w-full rounded bg-emerald-600 p-3 font-semibold text-white hover:bg-emerald-700">
        Guardar cambios
      </button>
    </form>
  );
}

export default function Contacto() {
  const { tienda } = useTienda();
  const esAdmin = getUsuario()?.rol === 'admin';
  const duena = tienda?.duena ?? 'Doña Narda';
  const telefono = tienda?.telefono ?? '76518221';
  const whatsapp = telefono.length <= 8 ? `591${telefono}` : telefono;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-3xl font-bold text-emerald-800">Contacto con la tienda</h1>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-white p-6 shadow">
          <p className="text-sm text-gray-500">Dueña de la tienda</p>
          <p className="text-2xl font-bold">{duena}</p>
          <p className="mt-3 text-sm text-gray-500">Celular</p>
          <p className="text-3xl font-extrabold text-emerald-700">{telefono}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`tel:${telefono}`} className="rounded bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700">
              Llamar
            </a>
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="rounded border border-emerald-600 px-4 py-2 font-semibold text-emerald-700 hover:bg-emerald-50">
              WhatsApp
            </a>
          </div>
        </div>

        <div className={`rounded-xl p-6 shadow ${tienda?.abierto ? 'bg-emerald-100' : 'bg-red-100'}`}>
          <p className="text-sm text-gray-600">Estado actual</p>
          <p className="text-2xl font-bold">
            {tienda?.abierto ? 'Abierta' : 'Cerrada'}
          </p>
          {!tienda?.abierto && tienda?.proximaApertura && (
            <p className="mt-2">
              Abrirá: <b>{tienda.proximaApertura}</b>
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-xl border-l-4 border-yellow-500 bg-yellow-50 p-5 text-yellow-900">
        <b>Importante:</b> escribe o llama al <b>{telefono}</b> antes de traer cualquier
        material, por si {duena} salió por una emergencia.
      </div>

      {esAdmin && <PanelAdmin />}
    </div>
  );
}   