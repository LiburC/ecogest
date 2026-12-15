import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { api, mensajeError } from '../api';
import type { Material } from '../api';
import { ImagenMaterial } from '../materialUi';

type Formulario = {
  nombre: string;
  precio: string;
  unidad: string;
  condiciones: string;
  imagen: string;
};

const vacio: Formulario = { nombre: '', precio: '', unidad: 'kg', condiciones: '', imagen: '' };

function reducirImagen(archivo: File, max = 600): Promise<string> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onerror = () => reject(new Error('No se pudo leer la imagen'));
    lector.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen válida'));
      img.onload = () => {
        const escala = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * escala);
        canvas.height = Math.round(img.height * escala);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(lector.result);
    };
    lector.readAsDataURL(archivo);
  });
}

function IconoLapiz() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function IconoBasura() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

export default function Materiales() {
  const [lista, setLista] = useState<Material[]>([]);
  const [form, setForm] = useState<Formulario>(vacio);
  const [editId, setEditId] = useState<number | null>(null);
  const [modal, setModal] = useState(false);
  const [error, setError] = useState('');
  const [errorPagina, setErrorPagina] = useState('');
  const [aviso, setAviso] = useState('');
  const [baja, setBaja] = useState<Material | null>(null);
  const [guardando, setGuardando] = useState(false);

  const mostrarAviso = (texto: string) => {
    setAviso(texto);
    setTimeout(() => setAviso(''), 3000);
  };

  const cargar = async () => {
    try {
      const { data } = await api.get<Material[]>('/materiales', { params: { todos: true } });
      setLista(data);
    } catch (err) {
      setErrorPagina(mensajeError(err));
    }
  };

  useEffect(() => {
    void cargar();
  }, []);

  const abrirNuevo = () => {
    setEditId(null);
    setForm(vacio);
    setError('');
    setModal(true);
  };

  const abrirEditar = (m: Material) => {
    setEditId(m.id);
    setForm({
      nombre: m.nombre,
      precio: String(m.precio),
      unidad: m.unidad,
      condiciones: m.condiciones ?? '',
      imagen: m.imagen ?? '',
    });
    setError('');
    setModal(true);
  };

  const cerrar = () => {
    setModal(false);
    setEditId(null);
    setForm(vacio);
    setError('');
  };

  const elegirImagen = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    setError('');
    try {
      const imagen = await reducirImagen(archivo);
      setForm((f) => ({ ...f, imagen }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la imagen');
    }
  };

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setGuardando(true);
    const body = {
      nombre: form.nombre.trim(),
      precio: Number(form.precio),
      unidad: form.unidad,
      condiciones: form.condiciones.trim(),
      imagen: form.imagen,
    };
    try {
      if (editId) await api.put(`/materiales/${editId}`, body);
      else await api.post('/materiales', body);
      mostrarAviso(editId ? 'Material actualizado' : 'Material agregado');
      cerrar();
      await cargar();
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  const confirmarBaja = async () => {
    if (!baja) return;
    try {
      await api.delete(`/materiales/${baja.id}`);
      mostrarAviso('Material dado de baja');
      await cargar();
    } catch (err) {
      setErrorPagina(mensajeError(err));
    } finally {
      setBaja(null);
    }
  };

  const restaurar = async (m: Material) => {
    try {
      await api.patch(`/materiales/${m.id}/restaurar`);
      mostrarAviso('Material restaurado');
      await cargar();
    } catch (err) {
      setErrorPagina(mensajeError(err));
    }
  };

  const generarPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('EcoGest - Listado de materiales', 14, 18);
    doc.setFontSize(10);
    doc.text(`Generado: ${new Date().toLocaleString()}`, 14, 25);
    autoTable(doc, {
      startY: 30,
      head: [['Material', 'Precio', 'Unidad', 'Condiciones', 'Estado']],
      body: lista.map((m) => [
        m.nombre,
        `Bs ${Number(m.precio).toFixed(2)}`,
        m.unidad,
        m.condiciones || '-',
        m.activo ? 'Activo' : 'Inactivo',
      ]),
      headStyles: { fillColor: [4, 120, 87] },
    });
    doc.save('materiales-ecogest.pdf');
  };

  return (
    <div>
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-linear-to-r from-emerald-600 to-teal-500 p-6 text-white shadow-lg md:p-8">
        <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">Gestión de materiales</h1>
            <p className="mt-1 text-emerald-50">
              Agrega, edita o da de baja los materiales que recibe la tienda.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={abrirNuevo}
              className="rounded-full bg-white px-5 py-2 font-bold text-emerald-800 shadow-md transition hover:-translate-y-0.5 hover:bg-lime-200"
            >
              Nuevo material
            </button>
            <button
              onClick={generarPDF}
              className="rounded-full border border-white/60 bg-white/10 px-5 py-2 font-semibold backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/25"
            >
              Descargar PDF
            </button>
          </div>
        </div>
      </div>

      {aviso && (
        <p className="mb-4 rounded-2xl bg-emerald-100 p-3 font-medium text-emerald-800">{aviso}</p>
      )}
      {errorPagina && (
        <p className="mb-4 rounded-2xl bg-red-100 p-3 font-medium text-red-700">{errorPagina}</p>
      )}
      {lista.length === 0 && !errorPagina && (
        <p className="text-gray-500">Aún no hay materiales. Pulsa “Nuevo material” para agregar el primero.</p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {lista.map((m, i) => (
          <div
            key={m.id}
            className={`overflow-hidden rounded-3xl border border-white bg-white/80 shadow-lg backdrop-blur transition hover:-translate-y-1 hover:shadow-2xl ${
              m.activo ? '' : 'opacity-80'
            }`}
          >
            <div className="relative">
              <ImagenMaterial
                material={m}
                indice={i}
                className={`h-44 w-full ${m.activo ? '' : 'grayscale'}`}
              />
              <span
                className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold text-white shadow ${
                  m.activo ? 'bg-emerald-500' : 'bg-gray-700'
                }`}
              >
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-white align-middle" />
                {m.activo ? 'Activo' : 'Inactivo'}
              </span>
            </div>
            <div className="p-5">
              <h2 className="text-xl font-bold">{m.nombre}</h2>
              <p className="mt-1 text-3xl font-extrabold text-emerald-700">
                Bs {Number(m.precio).toFixed(2)}
                <span className="text-base font-normal text-gray-500"> / {m.unidad}</span>
              </p>
              <p className="mt-2 line-clamp-2 text-sm text-gray-600">
                {m.condiciones || 'Sin condiciones especiales'}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  onClick={() => abrirEditar(m)}
                  className="flex items-center justify-center gap-2 rounded-full bg-linear-to-r from-sky-500 to-indigo-500 px-4 py-2 font-semibold text-white shadow-md shadow-indigo-500/30 transition hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
                >
                  <IconoLapiz /> Editar
                </button>
                {m.activo ? (
                  <button
                    onClick={() => setBaja(m)}
                    className="flex items-center justify-center gap-2 rounded-full bg-linear-to-r from-rose-500 to-red-500 px-4 py-2 font-semibold text-white shadow-md shadow-red-500/30 transition hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
                  >
                    <IconoBasura /> Dar de baja
                  </button>
                ) : (
                  <button
                    onClick={() => void restaurar(m)}
                    className="flex items-center justify-center gap-2 rounded-full bg-linear-to-r from-emerald-500 to-teal-500 px-4 py-2 font-semibold text-white shadow-md shadow-emerald-500/30 transition hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
                  >
                    Restaurar
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Ventana para agregar / editar */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={guardar}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
          >
            <h2 className="mb-4 text-2xl font-extrabold text-emerald-800">
              {editId ? 'Editar material' : 'Nuevo material'}
            </h2>

            <div className="mb-4 overflow-hidden rounded-2xl border border-emerald-100">
              <ImagenMaterial
                material={{ nombre: form.nombre || 'Material', imagen: form.imagen || null }}
                className="h-40 w-full"
              />
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
              <label className="cursor-pointer rounded-full bg-linear-to-r from-violet-500 to-purple-500 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5">
                {form.imagen ? 'Cambiar imagen' : 'Subir imagen'}
                <input type="file" accept="image/*" onChange={(e) => void elegirImagen(e)} className="hidden" />
              </label>
              {form.imagen && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, imagen: '' })}
                  className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                >
                  Quitar imagen
                </button>
              )}
            </div>

            <label className="mb-1 block text-sm font-semibold">Nombre</label>
            <input
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="mb-4 w-full rounded-xl border p-3"
            />

            <div className="mb-4 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-semibold">Precio (Bs)</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.precio}
                  onChange={(e) => setForm({ ...form, precio: e.target.value })}
                  className="w-full rounded-xl border p-3"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold">Se cobra por</label>
                <div className="flex gap-1">
                  {(['kg', 'unidad'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setForm({ ...form, unidad: u })}
                      className={`flex-1 rounded-xl border p-3 text-sm font-semibold transition ${
                        form.unidad === u
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'hover:bg-emerald-50'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="mb-1 block text-sm font-semibold">Condiciones</label>
            <textarea
              rows={3}
              placeholder="Ej: limpio, seco y aplastado"
              value={form.condiciones}
              onChange={(e) => setForm({ ...form, condiciones: e.target.value })}
              className="mb-4 w-full rounded-xl border p-3"
            />

            {error && <p className="mb-4 rounded-xl bg-red-100 p-3 text-sm text-red-700">{error}</p>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={cerrar}
                className="flex-1 rounded-full border px-4 py-3 font-semibold transition hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                disabled={guardando}
                className="flex-1 rounded-full bg-linear-to-r from-emerald-500 to-teal-500 px-4 py-3 font-bold text-white shadow-md transition hover:-translate-y-0.5 disabled:opacity-60"
              >
                {guardando ? 'Guardando...' : editId ? 'Guardar cambios' : 'Agregar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmación de baja */}
      {baja && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <h2 className="mt-2 text-xl font-extrabold">¿Dar de baja “{baja.nombre}”?</h2>
            <p className="mt-2 text-sm text-gray-600">
              Dejará de aparecer para los usuarios, pero no se pierde: puedes restaurarlo cuando quieras.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setBaja(null)}
                className="flex-1 rounded-full border px-4 py-2 font-semibold transition hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={() => void confirmarBaja()}
                className="flex-1 rounded-full bg-linear-to-r from-rose-500 to-red-500 px-4 py-2 font-bold text-white shadow-md transition hover:-translate-y-0.5"
              >
                Sí, dar de baja
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}