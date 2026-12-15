import { useEffect, useState } from 'react';
import { api, mensajeError } from '../api';
import type { Material } from '../api';
import { ImagenMaterial } from '../materialUi';

export default function Dashboard() {
  const [materiales, setMateriales] = useState<Material[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<Material[]>('/materiales')
      .then((r) => setMateriales(r.data))
      .catch((e) => setError(mensajeError(e)));
  }, []);

  return (
    <div>
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-linear-to-r from-teal-600 to-emerald-500 p-6 text-white shadow-lg md:p-8">
        <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
        <h1 className="relative text-3xl font-extrabold">Materiales y precios vigentes</h1>
        <p className="relative mt-2 text-emerald-50">
          Revisa cuánto pagamos y las condiciones que debe cumplir cada material.
        </p>
      </div>

      {error && <p className="mb-4 rounded-xl bg-red-100 p-3 text-red-700">{error}</p>}
      {materiales.length === 0 && !error && (
        <p className="text-gray-500">Aún no hay materiales registrados.</p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {materiales.map((m, i) => (
          <div
            key={m.id}
            className="group overflow-hidden rounded-3xl border border-white bg-white/80 shadow-lg backdrop-blur transition hover:-translate-y-1 hover:shadow-2xl"
          >
            <div className="relative h-48 overflow-hidden">
              <ImagenMaterial
                material={m}
                indice={i}
                className="h-full w-full transition duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent p-4 pt-12">
                <h2 className="text-xl font-bold text-white drop-shadow">{m.nombre}</h2>
              </div>
              <span className="absolute right-3 top-3 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-emerald-800 backdrop-blur">
                por {m.unidad}
              </span>
            </div>
            <div className="p-5">
              <p className="text-4xl font-extrabold text-emerald-700">
                Bs {Number(m.precio).toFixed(2)}
                <span className="text-base font-normal text-gray-500"> / {m.unidad}</span>
              </p>
              <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
                <b>Condiciones:</b> {m.condiciones || 'Sin condiciones especiales'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}