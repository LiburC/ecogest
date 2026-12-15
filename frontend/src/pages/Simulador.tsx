import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, mensajeError } from '../api';
import type { Material } from '../api';
import { useTienda } from '../useTienda';
import { ImagenMaterial } from '../materialUi';

type Resultado = {
  material: string;
  unidad: string;
  precioUnitario: number;
  peso: number;
  total: number;
};

const etiqueta = (cantidad: number, unidad: string) =>
  `${cantidad} ${unidad === 'kg' ? 'kg' : cantidad === 1 ? 'unidad' : 'unidades'}`;

export default function Simulador() {
  const { tienda } = useTienda();
  const [materiales, setMateriales] = useState<Material[]>([]);
  const [materialId, setMaterialId] = useState('');
  const [peso, setPeso] = useState('');
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<Material[]>('/materiales').then((r) => setMateriales(r.data));
  }, []);

  const duena = tienda?.duena ?? 'Doña Narda';
  const telefono = tienda?.telefono ?? '76518221';
  const whatsapp = telefono.length <= 8 ? `591${telefono}` : telefono;

  const indice = materiales.findIndex((m) => String(m.id) === materialId);
  const seleccionado = indice >= 0 ? materiales[indice] : undefined;
  const porUnidad = seleccionado?.unidad === 'unidad';

  const calcular = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setResultado(null);
    try {
      const { data } = await api.post<Resultado>('/materiales/simular', {
        materialId: Number(materialId),
        peso: Number(peso),
      });
      setResultado(data);
    } catch (err) {
      setError(mensajeError(err));
    }
  };

  const mensajeWA = resultado
    ? `Hola ${duena}, quiero llevar ${etiqueta(resultado.peso, resultado.unidad)} de ${resultado.material}. Según el simulador de EcoGest me corresponderían Bs ${resultado.total.toFixed(2)}. ¿La tienda está atendiendo?`
    : '';

  return (
    <div className="mx-auto max-w-5xl">
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-linear-to-r from-emerald-600 to-teal-500 p-6 text-white shadow-lg md:p-8">
        <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
        <h1 className="relative text-3xl font-extrabold">Avísale a {duena} lo que llevarás</h1>
        <p className="relative mt-2 max-w-2xl text-emerald-50">
          Elige el material que quieres calcular y cuánto llevarás. Te mostramos cuánto
          te pagará {duena} y puedes avisarle por WhatsApp antes de ir.
        </p>
      </div>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <form
          onSubmit={calcular}
          className="rounded-3xl border border-white bg-white/80 p-6 shadow-lg backdrop-blur"
        >
          <label className="mb-1 block text-sm font-semibold">
            1. ¿Qué material quieres calcular?
          </label>
          <select
            required
            value={materialId}
            onChange={(e) => {
              setMaterialId(e.target.value);
              setResultado(null);
            }}
            className="mb-4 w-full rounded-xl border p-3"
          >
            <option value="">Selecciona un material...</option>
            {materiales.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre} (Bs {Number(m.precio).toFixed(2)} / {m.unidad})
              </option>
            ))}
          </select>

          {seleccionado && (
            <div className="mb-4 overflow-hidden rounded-2xl border border-emerald-100">
              <ImagenMaterial material={seleccionado} indice={indice} className="h-36 w-full" />
              <p className="bg-emerald-50 p-3 text-sm text-emerald-900">
                <b>Cómo debe venir:</b> {seleccionado.condiciones || 'Sin condiciones especiales'}
              </p>
            </div>
          )}

          <label className="mb-1 block text-sm font-semibold">
            2. {porUnidad ? '¿Cuántas unidades llevarás?' : '¿Cuántos kg llevarás?'}
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={peso}
            onChange={(e) => setPeso(e.target.value)}
            className="mb-4 w-full rounded-xl border p-3"
          />

          {error && <p className="mb-4 rounded-xl bg-red-100 p-3 text-sm text-red-700">{error}</p>}
          <button className="w-full rounded-full bg-linear-to-r from-emerald-500 to-teal-500 p-3 font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
            Calcular cuánto cobraré
          </button>
        </form>

        <div className="flex flex-col gap-4">
          {resultado ? (
            <div className="overflow-hidden rounded-3xl bg-white shadow-xl">
              <div className="bg-linear-to-br from-emerald-500 to-teal-600 p-6 text-center text-white">
                <p className="text-sm text-emerald-100">{duena} te pagará aproximadamente</p>
                <p className="mt-2 text-5xl font-extrabold">Bs {resultado.total.toFixed(2)}</p>
                <p className="mt-3 text-sm text-emerald-100">
                  por {etiqueta(resultado.peso, resultado.unidad)} de {resultado.material}, a Bs{' '}
                  {resultado.precioUnitario.toFixed(2)} por {resultado.unidad}
                </p>
              </div>
              <div className="space-y-3 p-4">
                <p
                  className={`rounded-xl p-3 text-center text-sm font-medium ${
                    tienda?.abierto ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                  }`}
                >
                  {tienda?.abierto
                    ? 'La tienda está abierta'
                    : `La tienda está cerrada${tienda?.proximaApertura ? ` · Abrirá: ${tienda.proximaApertura}` : ''}`}
                </p>
                <a
                  href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(mensajeWA)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-full bg-linear-to-r from-green-500 to-emerald-600 px-5 py-3 font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  Avisar a {duena} por WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <div className="flex min-h-48 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-emerald-300 bg-white/50 p-6 text-center text-emerald-700">
              Aquí verás cuánto cobrarás cuando completes los datos.
            </div>
          )}

          <p className="rounded-2xl border border-yellow-300 bg-yellow-50 p-4 text-sm text-yellow-900">
            Nota: es un valor estimado. El monto final se confirma al pesar tu material en la
            tienda. Antes de ir, llama o escribe a <b>{duena}</b> al <b>{telefono}</b>.
          </p>
        </div>
      </div>
    </div>
  );
}