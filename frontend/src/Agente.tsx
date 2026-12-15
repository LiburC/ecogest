import { useEffect, useRef, useState } from 'react';
import { api, getUsuario, mensajeError } from './api';
import { IconoAgente, IconoCerrar, IconoEnviar } from './iconos';

type Turno = { rol: 'usuario' | 'agente'; texto: string };
type Modo = 'ia' | 'reglas';

const SUGERENCIAS_USUARIO = ['¿Está abierta la tienda?', '¿Cuánto pagan por el cartón?', 'Lista de precios'];
const SUGERENCIAS_ADMIN = ['¿Cuánto gané este mes?', 'Resumen de ventas de hoy', '¿Está abierta la tienda?'];

/** Asistente flotante: responde sobre precios, cálculos, estado de la tienda y (admin) ventas. */
export default function Agente() {
  const esAdmin = getUsuario()?.rol === 'admin';
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Turno[]>([
    { rol: 'agente', texto: '¡Hola! Soy el asistente de EcoGest. Pregúntame por precios, cuánto te pagarían por tu material o si la tienda está abierta.' },
  ]);
  const [texto, setTexto] = useState('');
  const [cargando, setCargando] = useState(false);
  const [modo, setModo] = useState<Modo | null>(null);
  const fin = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (abierto && modo === null) {
      api.get<{ modo: Modo }>('/agente/estado').then((r) => setModo(r.data.modo)).catch(() => undefined);
    }
  }, [abierto, modo]);

  useEffect(() => {
    fin.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [mensajes, cargando, abierto]);

  const enviar = async (pregunta: string) => {
    const mensaje = pregunta.trim();
    if (!mensaje || cargando) return;
    const historial = mensajes.slice(1).slice(-8);
    setMensajes((m) => [...m, { rol: 'usuario', texto: mensaje }]);
    setTexto('');
    setCargando(true);
    try {
      const { data } = await api.post<{ respuesta: string; modo: Modo }>('/agente/chat', { mensaje, historial });
      setModo(data.modo);
      setMensajes((m) => [...m, { rol: 'agente', texto: data.respuesta }]);
    } catch (e) {
      setMensajes((m) => [...m, { rol: 'agente', texto: `No pude responder: ${mensajeError(e)}` }]);
    } finally {
      setCargando(false);
    }
  };

  const sugerencias = esAdmin ? SUGERENCIAS_ADMIN : SUGERENCIAS_USUARIO;

  return (
    <>
      {!abierto && (
        <button
          onClick={() => setAbierto(true)}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-linear-to-r from-emerald-500 to-teal-500 px-5 py-3 font-bold text-white shadow-xl shadow-emerald-900/30 transition hover:-translate-y-0.5"
          aria-label="Abrir el asistente"
        >
          <IconoAgente className="h-6 w-6" />
          <span className="hidden sm:inline">Asistente</span>
        </button>
      )}

      {abierto && (
        <section
          className="fixed inset-x-0 bottom-0 z-50 flex h-[75dvh] flex-col overflow-hidden rounded-t-3xl border border-white/70 bg-white shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[34rem] sm:w-96 sm:rounded-3xl"
          aria-label="Asistente de EcoGest"
        >
          <header className="flex items-center justify-between bg-linear-to-r from-emerald-600 to-teal-500 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <IconoAgente className="h-6 w-6" />
              <div className="leading-tight">
                <p className="font-bold">Asistente EcoGest</p>
                <p className="text-xs text-emerald-100">
                  {modo === 'ia' ? 'Con inteligencia artificial' : modo === 'reglas' ? 'Modo básico (sin IA externa)' : 'Conectando…'}
                </p>
              </div>
            </div>
            <button onClick={() => setAbierto(false)} aria-label="Cerrar el asistente" className="rounded-full p-1.5 hover:bg-white/20">
              <IconoCerrar className="h-5 w-5" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-emerald-50/40 p-4">
            {mensajes.map((m, i) => (
              <div key={i} className={`flex ${m.rol === 'usuario' ? 'justify-end' : 'justify-start'}`}>
                <p
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm shadow-sm ${
                    m.rol === 'usuario' ? 'rounded-br-sm bg-emerald-600 text-white' : 'rounded-bl-sm bg-white text-gray-800'
                  }`}
                >
                  {m.texto}
                </p>
              </div>
            ))}
            {cargando && <p className="text-sm text-gray-500">Escribiendo…</p>}
            {mensajes.length === 1 && (
              <div className="flex flex-wrap gap-2">
                {sugerencias.map((s) => (
                  <button key={s} onClick={() => enviar(s)} className="rounded-full border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={fin} />
          </div>

          <div className="flex gap-2 border-t border-emerald-100 bg-white p-3">
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && enviar(texto)}
              maxLength={500}
              placeholder="Escribe tu pregunta…"
              className="min-w-0 flex-1 rounded-full border border-emerald-200 px-4 py-2 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            />
            <button
              onClick={() => enviar(texto)}
              disabled={cargando || !texto.trim()}
              aria-label="Enviar"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white disabled:opacity-40"
            >
              <IconoEnviar className="h-5 w-5" />
            </button>
          </div>
        </section>
      )}
    </>
  );
}
