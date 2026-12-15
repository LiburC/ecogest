/**
 * Reglas de la contraseña. Son las mismas que aplica el backend
 * (backend/src/auth/password.util.ts): si las cuatro primeras se cumplen,
 * el servidor siempre la acepta.
 */

export type Fortaleza = 'debil' | 'intermedio' | 'fuerte';

export type Reglas = {
  largo: boolean; // como mínimo 8 caracteres
  mayusMinus: boolean; // mayúsculas y minúsculas
  numero: boolean; // al menos un número
  simbolos: boolean; // se aceptan todos los símbolos
  coinciden: boolean; // la confirmación es igual
};

export function evaluarReglas(password: string, confirmar: string): Reglas {
  return {
    largo: password.length >= 8,
    mayusMinus: /[a-záéíóúñü]/.test(password) && /[A-ZÁÉÍÓÚÑÜ]/.test(password),
    numero: /\d/.test(password),
    // No se prohíbe ningún símbolo: esta regla solo informa, y se marca cuando ya hay algo escrito.
    simbolos: password.length > 0,
    coinciden: password.length > 0 && password === confirmar,
  };
}

export const todasCumplidas = (r: Reglas) => Object.values(r).every(Boolean);

export function fortaleza(p: string): Fortaleza {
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
