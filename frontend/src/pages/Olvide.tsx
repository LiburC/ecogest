import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, mensajeError } from '../api';

export default function Olvide() {
  const [email, setEmail] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [enlaceDemo, setEnlaceDemo] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    setEnlaceDemo('');
    setEnviando(true);
    try {
      const { data } = await api.post<{ mensaje: string; enlaceDemo?: string }>(
        '/auth/olvide',
        { email },
      );
      setMensaje(data.mensaje);
      // Solo aparece si el servidor tiene activado el modo demostración (inseguro, apagado por defecto).
      if (data.enlaceDemo) setEnlaceDemo(data.enlaceDemo);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-emerald-300 via-teal-100 to-lime-200 p-4">
      <form onSubmit={enviar} className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
        <h1 className="mb-2 text-center text-2xl font-bold text-emerald-700">Recuperar contraseña</h1>
        <p className="mb-6 text-center text-sm text-gray-500">
          Escribe tu correo. Si está registrado, te enviaremos un mensaje con un enlace para crear una
          nueva contraseña. El enlace funciona una sola vez y vence en 15 minutos.
        </p>

        <label className="mb-1 block text-sm font-medium">Correo</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded border p-2"
        />

        {error && <p className="mb-4 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
        {mensaje && (
          <p className="mb-4 rounded bg-emerald-100 p-2 text-sm text-emerald-800">{mensaje}</p>
        )}
        {enlaceDemo && (
          <p className="mb-4 break-all rounded bg-yellow-100 p-2 text-sm text-yellow-900">
            <b>Modo demostración (inseguro):</b>{' '}
            <a href={enlaceDemo} className="underline">
              abrir enlace de recuperación
            </a>
          </p>
        )}

        <button
          disabled={enviando}
          className="w-full rounded bg-emerald-600 p-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {enviando ? 'Enviando...' : 'Enviarme el enlace por correo'}
        </button>
        <p className="mt-4 text-center text-sm">
          <Link to="/login" className="text-emerald-700 underline">Volver al login</Link>
        </p>
      </form>
    </div>
  );
}
