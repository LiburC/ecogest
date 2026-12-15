import { randomInt } from 'node:crypto';

/**
 * Dibuja el texto del CAPTCHA como una imagen SVG hecha de pequeños cuadrados
 * (fuente de puntos 5x7). El SVG NO contiene el texto como letras, así que un
 * programa no puede leerlo directamente: tendría que reconocer la imagen.
 */

// Sin 0/O ni 1/I para que nadie se confunda al escribir.
export const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const FUENTE: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
};

const COLORES = ['#1e3a8a', '#065f46', '#6b21a8', '#9a3412', '#0f172a', '#7f1d1d'];

const azar = (min: number, max: number) => min + (randomInt(0, 1001) / 1000) * (max - min);

export function textoAleatorio(largo = 5): string {
  let t = '';
  for (let i = 0; i < largo; i++) t += ALFABETO[randomInt(0, ALFABETO.length)];
  return t;
}

export function dibujarCaptcha(texto: string): string {
  const ancho = 176;
  const alto = 60;
  const celda = 5.7;
  const separacion = 32;
  const anchoTexto = separacion * (texto.length - 1) + celda * 5;
  const margen = (ancho - anchoTexto) / 2;

  const partes: string[] = [];
  partes.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}">`,
    `<rect width="${ancho}" height="${alto}" fill="#f0fdf4"/>`,
  );

  // Ruido de fondo: curvas y puntos.
  for (let i = 0; i < 4; i++) {
    const c = COLORES[randomInt(0, COLORES.length)];
    partes.push(
      `<path d="M${azar(0, 30).toFixed(1)} ${azar(5, 55).toFixed(1)} ` +
        `Q${azar(50, 120).toFixed(1)} ${azar(-10, 70).toFixed(1)} ` +
        `${azar(150, ancho).toFixed(1)} ${azar(5, 55).toFixed(1)}" ` +
        `stroke="${c}" stroke-width="1" fill="none" opacity="0.32"/>`,
    );
  }
  for (let i = 0; i < 35; i++) {
    partes.push(
      `<circle cx="${azar(0, ancho).toFixed(1)}" cy="${azar(0, alto).toFixed(1)}" ` +
        `r="${azar(0.6, 1.6).toFixed(1)}" fill="${COLORES[randomInt(0, COLORES.length)]}" opacity="0.35"/>`,
    );
  }

  // Cada letra: cuadritos con giro, inclinación y desplazamiento al azar.
  [...texto].forEach((letra, i) => {
    const glifo = FUENTE[letra];
    if (!glifo) return;
    const color = COLORES[randomInt(0, COLORES.length)];
    const cx = margen + i * separacion + (celda * 5) / 2;
    const cy = alto / 2 + azar(-3, 3);
    const giro = azar(-9, 9).toFixed(1);
    const inclina = azar(-7, 7).toFixed(1);
    const x0 = -(celda * 5) / 2;
    const y0 = -(celda * 7) / 2;

    const cuadros: string[] = [];
    glifo.forEach((fila, r) => {
      [...fila].forEach((punto, c) => {
        if (punto !== '#') return;
        const dx = azar(-0.25, 0.25);
        const dy = azar(-0.25, 0.25);
        cuadros.push(
          `<rect x="${(x0 + c * celda + dx).toFixed(2)}" y="${(y0 + r * celda + dy).toFixed(2)}" ` +
            `width="${(celda + 0.6).toFixed(2)}" height="${(celda + 0.6).toFixed(2)}" rx="0.8"/>`,
        );
      });
    });
    partes.push(
      `<g fill="${color}" transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) ` +
        `rotate(${giro}) skewX(${inclina})">${cuadros.join('')}</g>`,
    );
  });

  // Líneas que cruzan el texto.
  for (let i = 0; i < 2; i++) {
    partes.push(
      `<line x1="${azar(0, 25).toFixed(1)}" y1="${azar(8, 52).toFixed(1)}" ` +
        `x2="${azar(150, ancho).toFixed(1)}" y2="${azar(8, 52).toFixed(1)}" ` +
        `stroke="${COLORES[randomInt(0, COLORES.length)]}" stroke-width="1.2" opacity="0.4"/>`,
    );
  }

  partes.push('</svg>');
  return partes.join('');
}
