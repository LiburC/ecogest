import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, mensajeError } from '../api';
import type { DesafioCaptcha, Usuario } from '../api';
import { IconoReciclar, IconoRefrescar } from '../iconos';

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [captcha, setCaptcha] = useState<DesafioCaptcha | null>(null);
  const [respuesta, setRespuesta] = useState('');
  const [error, setError] = useState('');
  const [errorCaptcha, setErrorCaptcha] = useState('');
  const [cargando, setCargando] = useState(false);

  // Cada CAPTCHA sirve para un solo intento: se pide uno nuevo al entrar y tras cada fallo.
  const cargarCaptcha = useCallback(async () => {
    setRespuesta('');
    setErrorCaptcha('');
    try {
      const { data } = await api.get<DesafioCaptcha>('/auth/captcha');
      setCaptcha(data);
    } catch {
      setCaptcha(null);
      setErrorCaptcha('No se pudo cargar la verificación. Revisa que el servidor esté encendido.');
    }
  }, []);

  useEffect(() => {
    void cargarCaptcha();
  }, [cargarCaptcha]);

  const exigeCaptcha = captcha?.activo === true;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!captcha) {
      setError('Primero necesitamos cargar la verificación. Pulsa "Cambiar imagen".');
      return;
    }
    setCargando(true);
    try {
      const { data } = await api.post<{ access_token: string; usuario: Usuario }>('/auth/login', {
        email,
        password,
        ...(captcha.activo
          ? { captchaId: captcha.captchaId, captchaRespuesta: respuesta.trim() }
          : {}),
      });
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('usuario', JSON.stringify(data.usuario));
      nav('/');
    } catch (err) {
      setError(mensajeError(err));
      void cargarCaptcha();
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-emerald-300 via-teal-100 to-lime-200 p-4">
      <form onSubmit={enviar} className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
        <div className="mb-2 flex items-center justify-center gap-2 text-emerald-700">
          <IconoReciclar className="h-9 w-9" />
          <h1 className="text-3xl font-bold">EcoGest</h1>
        </div>
        <p className="mb-6 text-center text-sm text-gray-500">Gestión y valoración de reciclaje</p>

        <label className="mb-1 block text-sm font-medium">Correo</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded border p-2"
        />

        <label className="mb-1 block text-sm font-medium">Contraseña</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 w-full rounded border p-2"
        />

        {exigeCaptcha && captcha.activo && (
          <>
            <label className="mb-1 block text-sm font-medium">
              Verificación: escribe los caracteres de la imagen
            </label>
            <div className="mb-2 flex items-center gap-2">
              <img
                src={captcha.imagen}
                alt="Caracteres de verificación"
                className="h-14 flex-1 rounded border bg-emerald-50 object-contain"
              />
              <button
                type="button"
                onClick={() => void cargarCaptcha()}
                className="flex h-14 w-12 items-center justify-center rounded border text-emerald-700 transition hover:bg-emerald-50"
                aria-label="Cambiar imagen"
                title="Cambiar imagen"
              >
                <IconoRefrescar className="h-5 w-5" />
              </button>
            </div>
            <input
              required
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={8}
              value={respuesta}
              onChange={(e) => setRespuesta(e.target.value)}
              placeholder="Ej: K7M2P"
              className="mb-4 w-full rounded border p-2 uppercase tracking-widest"
            />
          </>
        )}
        {errorCaptcha && (
          <p className="mb-4 rounded bg-yellow-100 p-2 text-sm text-yellow-900">{errorCaptcha}</p>
        )}

        {error && <p className="mb-4 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}

        <button
          disabled={cargando}
          className="w-full rounded bg-emerald-600 p-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {cargando ? 'Ingresando...' : 'Ingresar'}
        </button>
        <p className="mt-4 text-center text-sm">
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className="text-emerald-700 underline">
            Regístrate
          </Link>
        </p>
        <p className="mt-2 text-center text-sm">
          <Link to="/olvide" className="text-emerald-700 underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </p>
      </form>
    </div>
  );
}
