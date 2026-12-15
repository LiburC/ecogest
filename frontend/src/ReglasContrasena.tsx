import { IconoCheck, IconoX } from './iconos';
import { evaluarReglas } from './contrasena';

const ITEMS: { clave: keyof ReturnType<typeof evaluarReglas>; texto: string }[] = [
  { clave: 'largo', texto: 'Como mínimo 8 caracteres' },
  { clave: 'mayusMinus', texto: 'Letras mayúsculas y minúsculas' },
  { clave: 'numero', texto: 'Número' },
  { clave: 'simbolos', texto: 'Todos los símbolos son válidos' },
  { clave: 'coinciden', texto: 'Las contraseñas coinciden' },
];

/** Lista de requisitos: marca verde con check si se cumple, roja con X si no. */
export default function ReglasContrasena({
  password,
  confirmar,
}: {
  password: string;
  confirmar: string;
}) {
  const reglas = evaluarReglas(password, confirmar);
  return (
    <ul className="mb-4 space-y-1.5 rounded-lg bg-slate-50 p-3 text-sm" aria-label="Requisitos de la contraseña">
      {ITEMS.map(({ clave, texto }) => {
        const cumple = reglas[clave];
        return (
          <li
            key={clave}
            data-cumple={cumple}
            className={`flex items-center gap-2 ${cumple ? 'text-emerald-700' : 'text-red-600'}`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${
                cumple ? 'bg-emerald-500' : 'bg-red-500'
              }`}
            >
              {cumple ? <IconoCheck className="h-3.5 w-3.5" /> : <IconoX className="h-3.5 w-3.5" />}
            </span>
            <span>{texto}</span>
            <span className="sr-only">{cumple ? '(cumple)' : '(no cumple)'}</span>
          </li>
        );
      })}
    </ul>
  );
}
