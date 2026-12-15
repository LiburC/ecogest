export const bs = (n: number) => `Bs ${Number(n).toFixed(2)}`;

export const pct = (n: number) => `${Number(n).toFixed(1)} %`;

export const redondear = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const dos = (n: number) => String(n).padStart(2, '0');

/** Fecha local (no UTC) en formato AAAA-MM-DD, para los <input type="date">. */
export function aISO(d: Date) {
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

export const hoyISO = () => aISO(new Date());

/** "2026-11-22" se muestra como "22/11/2026" (sin pasar por Date para evitar desfases de zona horaria). */
export function fechaCorta(f: string) {
  const [a, m, d] = f.split('-');
  return `${d}/${m}/${a}`;
}

export const cantidadTexto = (cantidad: number, unidad: string) =>
  unidad === 'kg' ? `${cantidad} kg` : `${cantidad} ${cantidad === 1 ? 'unidad' : 'unidades'}`;
