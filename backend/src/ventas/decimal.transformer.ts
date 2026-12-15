import type { ValueTransformer } from 'typeorm';

// PostgreSQL devuelve los decimales como texto; aquí los convertimos a número.
export const decimal: ValueTransformer = {
  to: (v?: number | null) => v,
  from: (v?: string | null) => (v === null || v === undefined ? v : parseFloat(v)),
};
