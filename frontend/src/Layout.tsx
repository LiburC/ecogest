import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api, getUsuario } from './api';
import { useTienda } from './useTienda';
import Agente from './Agente';
import {
  IconoApagar,
  IconoCerrar,
  IconoMenu,
  IconoReciclar,
  IconoTelefono,
  IconoUsuario,
} from './iconos';

type Item = { to: string; texto: string; fin?: boolean };

const claseLink = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
    isActive
      ? 'bg-linear-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/30'
      : 'text-emerald-900 hover:-translate-y-0.5 hover:bg-white hover:shadow-md'
  }`;

export default function Layout() {
  const nav = useNavigate();
  const usuario = getUsuario();
  const { tienda } = useTienda();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [perfil, setPerfil] = useState(false);

  const salir = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* igual cerramos la sesión */
    }
    localStorage.clear();
    nav('/login');
  };

  const esAdmin = usuario?.rol === 'admin';

  const izquierda: Item[] = esAdmin
    ? [
        { to: '/materiales', texto: 'Materiales' },
        { to: '/ventas', texto: 'Ventas' },
        { to: '/reportes', texto: 'Reportes' },
        { to: '/accesos', texto: 'Accesos' },
      ]
    : [
        { to: '/', texto: 'Inicio', fin: true },
        { to: '/precios', texto: 'Precios' },
        { to: '/simulador', texto: 'Simulador' },
      ];

  const derecha: Item[] = esAdmin
    ? [
        { to: '/precios', texto: 'Precios' },
        { to: '/estadisticas', texto: 'Estadísticas' },
        { to: '/tienda', texto: 'Mi tienda' },
      ]
    : [{ to: '/contacto', texto: 'Contacto' }];

  const enlaces = (lista: Item[], alCerrar?: () => void) =>
    lista.map((l) => (
      <NavLink key={l.to} to={l.to} end={l.fin} onClick={alCerrar} className={claseLink}>
        {l.texto}
      </NavLink>
    ));

  const estado = tienda && (
    <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-medium">
      <span
        className={`h-2.5 w-2.5 rounded-full ${
          tienda.abierto ? 'animate-pulse bg-green-400' : 'bg-red-400'
        }`}
      />
      {tienda.abierto
        ? 'Tienda abierta'
        : `Tienda cerrada${tienda.proximaApertura ? ` · Abrirá: ${tienda.proximaApertura}` : ''}`}
    </span>
  );

  return (
    <div className="relative min-h-screen bg-linear-to-br from-emerald-50 via-teal-50 to-lime-50">
      {/* Manchas de color translúcidas de fondo */}
      <div className="pointer-events-none fixed -left-32 top-32 h-80 w-80 rounded-full bg-emerald-300/30 blur-3xl" />
      <div className="pointer-events-none fixed -right-24 top-1/2 h-96 w-96 rounded-full bg-lime-300/30 blur-3xl" />
      <div className="pointer-events-none fixed bottom-0 left-1/3 h-72 w-72 rounded-full bg-teal-300/20 blur-3xl" />

      <div className="relative z-10">
        {/* Franja superior */}
        <div className="bg-linear-to-r from-emerald-950 via-emerald-900 to-teal-900 text-sm text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
            {estado ?? <span />}
            <div className="flex items-center gap-2">
              {tienda && (
                <a
                  href={`tel:${tienda.telefono}`}
                  className="hidden items-center gap-2 rounded-full bg-white/10 px-3 py-1 transition hover:bg-white/20 sm:flex"
                >
                  <IconoTelefono className="h-4 w-4" />
                  {tienda.duena}: {tienda.telefono}
                </a>
              )}

              <div className="relative">
                <button
                  onClick={() => setPerfil(!perfil)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 ring-2 ring-white/30 transition hover:bg-white/25"
                  aria-label="Perfil de usuario"
                >
                  <IconoUsuario />
                </button>
                {perfil && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setPerfil(false)} />
                    <div className="absolute right-0 z-50 mt-2 w-64 rounded-2xl bg-white p-4 text-gray-800 shadow-2xl">
                      <div className="flex items-center gap-3">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-br from-emerald-400 to-teal-500 text-white">
                          <IconoUsuario className="h-7 w-7" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-bold">{usuario?.nombre}</p>
                          <p className="truncate text-xs text-gray-500">{usuario?.email}</p>
                        </div>
                      </div>
                      <span className="mt-3 inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold capitalize text-emerald-800">
                        {usuario?.rol === 'admin' ? 'Administrador' : 'Usuario'}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <button
                onClick={salir}
                className="flex items-center gap-2 rounded-full bg-red-500 px-4 py-1.5 font-semibold shadow transition hover:-translate-y-0.5 hover:bg-red-600 hover:shadow-lg"
              >
                <IconoApagar className="h-4 w-4" />
                <span className="hidden sm:inline">Cerrar sesión</span>
                <span className="sm:hidden">Salir</span>
              </button>
            </div>
          </div>
        </div>

        {/* Menú flotante translúcido */}
        <header className="sticky top-3 z-30 mx-auto mt-4 max-w-6xl px-3">
          <div className="flex items-center justify-between rounded-full border border-white/70 bg-white/60 px-3 py-2 shadow-xl shadow-emerald-900/10 backdrop-blur-md lg:grid lg:grid-cols-[1fr_auto_1fr]">
            <nav className="hidden items-center justify-end gap-1 pr-4 lg:flex">
              {enlaces(izquierda)}
            </nav>

            <Link to={esAdmin ? '/materiales' : '/'} className="flex items-center gap-2 lg:-my-4 lg:self-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-lg ring-4 ring-emerald-200/60 lg:h-[4.5rem] lg:w-[4.5rem]">
              <IconoReciclar className="h-6 w-6 text-emerald-600 lg:h-10 lg:w-10" />
              </span>
              <span className="text-lg font-extrabold text-emerald-800 lg:hidden">EcoGest</span>
            </Link>

            <nav className="hidden items-center justify-start gap-1 pl-4 lg:flex">
              {enlaces(derecha)}
            </nav>

            <button
              onClick={() => setMenuAbierto(!menuAbierto)}
              className="flex items-center rounded-full bg-linear-to-r from-emerald-500 to-teal-500 px-4 py-2 text-white shadow-md lg:hidden"
              aria-label="Abrir menú"
            >
              {menuAbierto ? <IconoCerrar className="h-5 w-5" /> : <IconoMenu className="h-5 w-5" />}
            </button>
          </div>

          {menuAbierto && (
            <nav className="mt-2 flex flex-col gap-1 rounded-3xl border border-white/70 bg-white/80 p-3 shadow-xl backdrop-blur-md lg:hidden">
              {enlaces([...izquierda, ...derecha], () => setMenuAbierto(false))}
            </nav>
          )}
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 md:px-8">
          <Outlet />
        </main>

        <Agente />

        <footer className="bg-linear-to-r from-emerald-950 via-emerald-900 to-teal-900 p-6 text-center text-sm text-emerald-200">
          EcoGest · Sistema de gestión y valoración para tienda de reciclaje
        </footer>
      </div>
    </div>
  );
}