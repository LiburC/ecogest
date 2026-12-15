export type Fortaleza = 'debil' | 'intermedio' | 'fuerte';

export function evaluarPassword(p: string): Fortaleza {
  let puntos = 0;
  if (p.length >= 8) puntos++;
  if (p.length >= 12) puntos++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) puntos++;
  if (/\d/.test(p)) puntos++;
  if (/[^A-Za-z0-9]/.test(p)) puntos++;

  if (puntos <= 2) return 'debil';
  if (puntos <= 4) return 'intermedio';
  return 'fuerte';
}