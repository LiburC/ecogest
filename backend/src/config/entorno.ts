/**
 * Lectura y validación de las variables de entorno (archivo .env).
 * Si falta algo importante, la aplicación se detiene con un mensaje claro
 * en lugar de fallar más adelante con errores difíciles de entender.
 */

export type VariablesEntorno = Record<string, unknown>;

const texto = (env: VariablesEntorno, clave: string): string => {
  const valor = env[clave];
  return typeof valor === 'string' ? valor.trim() : '';
};

/** Convierte "true", "1", "si" o "sí" en verdadero; "false", "0" o "no" en falso. */
export function esVerdadero(valor: unknown, porDefecto = false): boolean {
  if (typeof valor !== 'string' || valor.trim() === '') return porDefecto;
  return ['true', '1', 'si', 'sí', 'yes'].includes(valor.trim().toLowerCase());
}

export function validarEntorno(env: VariablesEntorno): VariablesEntorno {
  const problemas: string[] = [];

  if (!texto(env, 'DATABASE_URL')) {
    const faltan = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'].filter(
      (k) => !texto(env, k),
    );
    if (faltan.length > 0) {
      problemas.push(
        `Falta la configuración de la base de datos: ${faltan.join(', ')} ` +
          '(o define DATABASE_URL).',
      );
    }
    const puerto = texto(env, 'DB_PORT');
    if (puerto && !/^\d{2,5}$/.test(puerto)) {
      problemas.push(`DB_PORT debe ser un número (por ejemplo 5432), no "${puerto}".`);
    }
  }

  const secreto = texto(env, 'JWT_SECRET');
  if (!secreto) {
    problemas.push('Falta JWT_SECRET (una clave larga y secreta para firmar las sesiones).');
  } else if (secreto.length < 16) {
    problemas.push('JWT_SECRET es muy corta: usa al menos 16 caracteres.');
  }

  const puertoApi = texto(env, 'PORT');
  if (puertoApi && !/^\d{2,5}$/.test(puertoApi)) {
    problemas.push(`PORT debe ser un número (por ejemplo 3000), no "${puertoApi}".`);
  }

  if (texto(env, 'SMTP_HOST') && (!texto(env, 'SMTP_USER') || !texto(env, 'SMTP_PASS'))) {
    problemas.push('Definiste SMTP_HOST pero faltan SMTP_USER y SMTP_PASS (el usuario y la contraseña del correo).');
  }
  const puertoSmtp = texto(env, 'SMTP_PORT');
  if (puertoSmtp && !/^\d{2,5}$/.test(puertoSmtp)) {
    problemas.push(`SMTP_PORT debe ser un número (465 o 587), no "${puertoSmtp}".`);
  }

  if (problemas.length > 0) {
    throw new Error(
      '\n\nConfiguración incompleta en el archivo backend/.env:\n' +
        problemas.map((p) => `  - ${p}`).join('\n') +
        '\n\nEjemplo de archivo completo: backend/.env.example\n',
    );
  }
  return env;
}

/** Lista de orígenes permitidos para CORS. "*" o vacío significa "cualquiera". */
export function origenesCors(valor: unknown): true | string[] {
  if (typeof valor !== 'string' || valor.trim() === '' || valor.trim() === '*') {
    return true;
  }
  return valor
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}
