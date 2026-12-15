import type { Reporte } from './api';
import { aISO } from './formato';

export type Periodo = 'mes' | 'trimestre' | 'anio' | 'todo';

export const PERIODOS: { clave: Periodo; texto: string }[] = [
  { clave: 'mes', texto: 'Este mes' },
  { clave: 'trimestre', texto: 'Últimos 3 meses' },
  { clave: 'anio', texto: 'Este año' },
  { clave: 'todo', texto: 'Todo' },
];

/** Fechas (AAAA-MM-DD) que corresponden a cada periodo. */
export function rangoDe(periodo: Periodo, hoy = new Date()): { desde?: string; hasta?: string } {
  const hasta = aISO(hoy);
  switch (periodo) {
    case 'mes':
      return { desde: aISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), hasta };
    case 'trimestre':
      return { desde: aISO(new Date(hoy.getFullYear(), hoy.getMonth() - 2, 1)), hasta };
    case 'anio':
      return { desde: `${hoy.getFullYear()}-01-01`, hasta };
    default:
      return {};
  }
}

/** Materiales ordenados del que más dinero dejó al que menos. */
export const rankingPorVentas = (r: Reporte) =>
  [...r.porMaterial].sort((a, b) => b.ingreso - a.ingreso);

export type Porcion = { nombre: string; valor: number; porcentaje: number };

/** Qué parte de lo vendido aportó cada material. Si son muchos, los menores se agrupan en "Otros". */
export function participacion(r: Reporte, maximo = 6): Porcion[] {
  const total = r.totales.ingreso;
  if (total <= 0) return [];
  const orden = rankingPorVentas(r).filter((m) => m.ingreso > 0);
  const principales = orden.slice(0, maximo);
  const resto = orden.slice(maximo).reduce((suma, m) => suma + m.ingreso, 0);
  const porciones = principales.map((m) => ({ nombre: m.material, valor: m.ingreso }));
  if (resto > 0) porciones.push({ nombre: 'Otros', valor: resto });
  return porciones.map((p) => ({ ...p, porcentaje: (p.valor / total) * 100 }));
}

export type PuntoDia = { fecha: string; etiqueta: string; ingreso: number; ganancia: number };

/** Ventas y ganancia día por día, en orden cronológico. */
export function serieDiaria(r: Reporte): PuntoDia[] {
  return [...r.porDia]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map((d) => ({
      fecha: d.fecha,
      etiqueta: `${d.fecha.slice(8, 10)}/${d.fecha.slice(5, 7)}`,
      ingreso: d.ingreso,
      ganancia: d.ganancia,
    }));
}

/** Rentabilidad: cuánto se gana por cada Bs invertido, por material. */
export const rentabilidad = (r: Reporte) =>
  [...r.porMaterial]
    .map((m) => ({ nombre: m.material, margen: m.porcentaje }))
    .sort((a, b) => b.margen - a.margen);

/** El día que más se vendió. */
export function mejorDia(r: Reporte): PuntoDia | null {
  const serie = serieDiaria(r);
  if (serie.length === 0) return null;
  return serie.reduce((mejor, d) => (d.ingreso > mejor.ingreso ? d : mejor));
}
