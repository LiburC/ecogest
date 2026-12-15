import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, mensajeError } from '../api';
import { evaluarReglas, fortaleza as calcularFortaleza, todasCumplidas } from '../contrasena';
import type { Fortaleza } from '../contrasena';
import ReglasContrasena from '../ReglasContrasena';

const estilos: Record<Fortaleza, string> = {
  debil: 'bg-red-500 w-1/3',
  intermedio: 'bg-yellow-500 w-2/3',
  fuerte: 'bg-emerald-600 w-full',
};

export default function Registro() {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const fortaleza = calcularFortaleza(password);
  const lista = todasCumplidas(evaluarReglas(password, confirmar));

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await api.post('/auth/register', { nombre, email, password });
      setOk(true);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-emerald-300 via-teal-100 to-lime-200 p-4">
      <form onSubmit={enviar} className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
        <h1 className="mb-6 text-center text-2xl font-bold text-emerald-700">Crear cuenta</h1>

        <label className="mb-1 block text-sm font-medium">Nombre</label>
        <input required value={nombre} onChange={(e) => setNombre(e.target.value)} className="mb-4 w-full rounded border p-2" />

        <label className="mb-1 block text-sm font-medium">Correo</label>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mb-4 w-full rounded border p-2" />

        <label className="mb-1 block text-sm font-medium">Contraseña</label>
        <input
          type="password"
          required
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-2 w-full rounded border p-2"
        />

        {password && (
          <div className="mb-3">
            <div className="h-2 w-full rounded bg-gray-200">
              <div className={`h-2 rounded ${estilos[fortaleza]}`} />
            </div>
            <p className="mt-1 text-sm">
              Fortaleza: <b>{fortaleza}</b>
            </p>
          </div>
        )}

        <label className="mb-1 block text-sm font-medium">Confirmar contraseña</label>
        <input
          type="password"
          required
          autoComplete="new-password"
          value={confirmar}
          onChange={(e) => setConfirmar(e.target.value)}
          className="mb-3 w-full rounded border p-2"
        />

        <ReglasContrasena password={password} confirmar={confirmar} />

        {error && <p className="mb-4 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
        {ok && (
          <p className="mb-4 rounded bg-emerald-100 p-2 text-sm text-emerald-800">
            Cuenta creada. Ya puedes iniciar sesión.
          </p>
        )}

        <button
          disabled={!lista || enviando || ok}
          className="w-full rounded bg-emerald-600 p-2 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {enviando ? 'Creando cuenta...' : 'Registrarme'}
        </button>
        <p className="mt-4 text-center text-sm">
          <Link to="/login" className="text-emerald-700 underline">Volver al login</Link>
        </p>
      </form>
    </div>
  );
}
