import { Link } from 'react-router-dom';
import { useTienda } from '../useTienda';

const razones = [
  {
    icono: '01',
    color: 'from-emerald-400 to-teal-500',
    titulo: 'Cuidas el planeta',
    texto:
      'Reciclar reduce la basura que termina en botaderos y evita contaminar el suelo, el agua y el aire.',
  },
  {
    icono: '02',
    color: 'from-amber-300 to-orange-400',
    titulo: 'Ahorras energía',
    texto:
      'Fabricar con material reciclado gasta menos energía que hacerlo desde cero. En el aluminio, el ahorro es muy grande.',
  },
  {
    icono: '03',
    color: 'from-lime-400 to-green-500',
    titulo: 'Proteges los recursos',
    texto:
      'Cada material que se reutiliza es menos petróleo, arena, madera o mineral que hay que extraer de la naturaleza.',
  },
  {
    icono: '04',
    color: 'from-sky-400 to-indigo-500',
    titulo: 'Generas valor',
    texto:
      'Lo que para ti es basura tiene precio: cobras por tus materiales y ayudas a crear trabajo en tu comunidad.',
  },
];

const datos = [
  { icono: 'Vidrio', texto: 'El vidrio se puede reciclar una y otra vez sin perder calidad.' },
  { icono: 'Aluminio', texto: 'Una lata de aluminio reciclada puede volver a ser lata en poco tiempo.' },
  { icono: 'PET', texto: 'Las botellas PET recicladas se convierten en nuevas botellas, fibras y envases.' },
];

const pasos = [
  { n: 1, color: 'from-emerald-400 to-teal-500', titulo: 'Revisa los precios', texto: 'Mira qué materiales recibimos, cuánto pagamos y cómo deben venir (limpios, aplastados, secos…).', to: '/precios', enlace: 'Ver precios' },
  { n: 2, color: 'from-sky-400 to-indigo-500', titulo: 'Calcula cuánto cobrarás', texto: 'Escribe el peso aproximado de tu material y te mostramos un valor estimado.', to: '/simulador', enlace: 'Ir al simulador' },
  { n: 3, color: 'from-amber-300 to-orange-400', titulo: 'Llama antes de venir', texto: 'Escribe o llama a la dueña para confirmar que la tienda está atendiendo.', to: '/contacto', enlace: 'Ver contacto' },
  { n: 4, color: 'from-lime-400 to-green-500', titulo: 'Trae tu material', texto: 'Llévalo con las condiciones indicadas y cobra en el momento.', to: '/precios', enlace: 'Ver condiciones' },
];

// Si guardas una foto en frontend/public/hero.jpg se usa como fondo.
// Si no existe, se ve solo el degradado de colores.
const fondoHero = {
  backgroundImage:
    "linear-gradient(120deg, rgba(4,47,36,0.88) 0%, rgba(13,148,136,0.55) 60%, rgba(101,163,13,0.35) 100%), url('/hero.jpg'), linear-gradient(135deg, #047857, #0d9488, #65a30d)",
  backgroundSize: 'cover',
  backgroundPosition: 'center',
};

export default function Inicio() {
  const { tienda } = useTienda();
  const duena = tienda?.duena ?? 'Doña Narda';
  const telefono = tienda?.telefono ?? '76518221';

  return (
    <div>
      {/* Portada */}
      <section
        style={fondoHero}
        className="relative overflow-hidden rounded-[2rem] p-6 text-white shadow-2xl md:p-12"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-white/10 backdrop-blur-sm" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-64 w-64 rounded-full bg-lime-300/20 blur-2xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <span className="inline-block rounded-full border border-white/30 bg-white/15 px-4 py-1 text-sm backdrop-blur">
              Reciclar es cuidar nuestro futuro
            </span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight md:text-6xl">
              Recicla con nosotros.
              <span className="block text-lime-300">Tu material tiene valor.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-emerald-50">
              En EcoGest te mostramos cuánto vale lo que reciclas, qué condiciones debe
              cumplir y cuándo puedes traerlo.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/precios"
                className="rounded-full bg-white px-6 py-3 font-semibold text-emerald-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-lime-200"
              >
                Ver precios
              </Link>
              <Link
                to="/simulador"
                className="rounded-full border border-white/60 bg-white/10 px-6 py-3 font-semibold backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/25"
              >
                Calcular mi pago
              </Link>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="rounded-3xl border border-white/30 bg-white/15 p-6 shadow-xl backdrop-blur-md">
              <p className="text-sm uppercase tracking-wide text-emerald-100">Estado de la tienda</p>
              <p className="mt-1 text-3xl font-bold">
                {tienda ? (tienda.abierto ? 'Abierta' : 'Cerrada') : 'Cargando...'}
              </p>
              {tienda && !tienda.abierto && tienda.proximaApertura && (
                <p className="mt-1 text-emerald-100">
                  Abrirá: <b>{tienda.proximaApertura}</b>
                </p>
              )}
              <hr className="my-4 border-white/20" />
              <p className="text-sm text-emerald-100">Antes de traer tu material, llama o escribe a</p>
              <p className="text-xl font-bold">{duena}</p>
              <a
                href={`tel:${telefono}`}
                className="mt-3 inline-block rounded-full bg-white px-5 py-2 font-semibold text-emerald-800 transition hover:bg-lime-200"
              >
                Llamar: {telefono}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Por qué reciclar */}
      <section className="mt-14">
        <h2 className="mb-2 text-3xl font-extrabold text-emerald-800">¿Por qué es importante reciclar?</h2>
        <p className="mb-6 text-gray-600">Pequeñas acciones de cada día hacen una gran diferencia.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {razones.map((r) => (
            <div
              key={r.titulo}
              className="rounded-3xl border border-white bg-white/70 p-5 shadow-lg backdrop-blur transition hover:-translate-y-1 hover:shadow-2xl"
            >
              <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br ${r.color} text-xl font-extrabold text-white shadow-md`}>
                {r.icono}
              </div>
              <h3 className="mb-2 mt-4 text-lg font-bold">{r.titulo}</h3>
              <p className="text-sm text-gray-600">{r.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Sabías que */}
      <section className="relative mt-14 overflow-hidden rounded-[2rem] bg-linear-to-r from-emerald-600 to-teal-600 p-6 text-white shadow-xl md:p-8">
        <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-12 right-10 h-52 w-52 rounded-full bg-lime-300/20 blur-xl" />
        <h2 className="relative mb-4 text-2xl font-extrabold">¿Sabías que…?</h2>
        <ul className="relative grid gap-3 md:grid-cols-3">
          {datos.map((d) => (
            <li key={d.texto} className="rounded-2xl border border-white/30 bg-white/15 p-4 backdrop-blur-sm">
              <span className="text-sm font-bold uppercase tracking-wide text-lime-200">{d.icono}</span>
              <p className="mt-2 text-sm">{d.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Cómo funciona */}
      <section className="mt-14">
        <h2 className="mb-6 text-3xl font-extrabold text-emerald-800">¿Cómo funciona?</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pasos.map((p) => (
            <div
              key={p.n}
              className="rounded-3xl border border-white bg-white/70 p-5 shadow-lg backdrop-blur transition hover:-translate-y-1 hover:shadow-2xl"
            >
              <div className={`flex h-11 w-11 items-center justify-center rounded-full bg-linear-to-br ${p.color} text-lg font-extrabold text-white shadow-md`}>
                {p.n}
              </div>
              <h3 className="mb-1 mt-3 font-bold">{p.titulo}</h3>
              <p className="mb-3 text-sm text-gray-600">{p.texto}</p>
              <Link to={p.to} className="text-sm font-semibold text-emerald-700 hover:underline">
                {p.enlace}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14 rounded-3xl border border-yellow-300 bg-yellow-50/80 p-5 shadow backdrop-blur">
        <h2 className="mb-1 text-lg font-bold text-yellow-900">Antes de traer tu material</h2>
        <p className="text-yellow-900">
          Escribe o llama a <b>{duena}</b> al <b>{telefono}</b> antes de venir, por si salió
          por una emergencia y la tienda no está atendiendo.
        </p>
      </section>
    </div>
  );
}