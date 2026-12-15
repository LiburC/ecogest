import net from 'node:net';
import tls from 'node:tls';
import { randomUUID } from 'node:crypto';

/**
 * Cliente SMTP mínimo, hecho con los módulos de Node (sin instalar nada).
 * Sirve para Gmail, Outlook, Brevo, etc.
 *
 *   Puerto 465: conexión cifrada desde el inicio (TLS directo).
 *   Puerto 587: conexión normal que se cifra con STARTTLS.
 */

export interface OpcionesSmtp {
  host: string;
  port: number;
  usuario: string;
  clave: string;
  /** Texto del remitente: "EcoGest <correo@dominio.com>" o solo el correo. */
  desde: string;
  para: string;
  asunto: string;
  html: string;
  /** Fuerza TLS directo (por defecto solo el puerto 465 lo usa). */
  directo?: boolean;
  /** false solo para pruebas con certificados propios. */
  verificarCertificado?: boolean;
  tiempoMs?: number;
}

type Respuesta = { codigo: number; texto: string };
type Conexion = net.Socket | tls.TLSSocket;

class Lector {
  private buffer = '';
  private lineas: string[] = [];
  private pendiente: { ok: (r: Respuesta) => void; mal: (e: Error) => void } | null = null;
  private error: Error | null = null;

  constructor(private readonly socket: Conexion) {
    socket.setEncoding('utf8');
    socket.on('data', this.alRecibir);
    socket.on('error', this.alFallar);
    socket.on('close', this.alCerrar);
  }

  private alRecibir = (dato: string) => {
    this.buffer += dato;
    let i: number;
    while ((i = this.buffer.indexOf('\n')) >= 0) {
      this.lineas.push(this.buffer.slice(0, i).replace(/\r$/, ''));
      this.buffer = this.buffer.slice(i + 1);
    }
    this.revisar();
  };
  private alFallar = (e: Error) => this.fallar(e);
  private alCerrar = () => this.fallar(new Error('El servidor de correo cerró la conexión'));

  private fallar(e: Error) {
    this.error ??= e;
    if (this.pendiente) {
      const p = this.pendiente;
      this.pendiente = null;
      p.mal(e);
    }
  }

  /** Una respuesta termina en la línea "NNN texto" (con espacio, no con guion). */
  private revisar() {
    if (!this.pendiente) return;
    const fin = this.lineas.findIndex((l) => /^\d{3}( |$)/.test(l));
    if (fin < 0) return;
    const bloque = this.lineas.splice(0, fin + 1);
    const p = this.pendiente;
    this.pendiente = null;
    p.ok({ codigo: Number(bloque[bloque.length - 1].slice(0, 3)), texto: bloque.map((l) => l.slice(4)).join('\n') });
  }

  leer(): Promise<Respuesta> {
    if (this.error && this.lineas.length === 0) return Promise.reject(this.error);
    return new Promise((ok, mal) => {
      this.pendiente = { ok, mal };
      this.revisar();
    });
  }

  /** Deja de escuchar (se usa antes de cifrar la conexión con STARTTLS). */
  soltar() {
    this.socket.off('data', this.alRecibir);
    this.socket.off('error', this.alFallar);
    this.socket.off('close', this.alCerrar);
  }
}

const b64 = (t: string) => Buffer.from(t, 'utf8').toString('base64');
const soloAscii = (t: string) => /^[\x20-\x7e]*$/.test(t);
const codificarCabecera = (t: string) => (soloAscii(t) ? t : `=?UTF-8?B?${b64(t)}?=`);

export function separarRemitente(texto: string): { nombre: string; correo: string } {
  const m = texto.match(/^\s*(.*?)\s*<([^<>\s]+)>\s*$/);
  if (m) return { nombre: m[1].replace(/^"|"$/g, ''), correo: m[2] };
  return { nombre: '', correo: texto.trim() };
}

function esperar<T>(promesa: Promise<T>, ms: number, mensaje: string): Promise<T> {
  return new Promise<T>((ok, mal) => {
    const t = setTimeout(() => mal(new Error(mensaje)), ms);
    promesa.then(
      (v) => { clearTimeout(t); ok(v); },
      (e: unknown) => { clearTimeout(t); mal(e instanceof Error ? e : new Error(String(e))); },
    );
  });
}

export function construirMensaje(o: Pick<OpcionesSmtp, 'desde' | 'para' | 'asunto' | 'html'>): string {
  const { nombre, correo } = separarRemitente(o.desde);
  const dominio = correo.split('@')[1] ?? 'localhost';
  const de = nombre ? `${codificarCabecera(nombre)} <${correo}>` : correo;
  const cuerpo = (b64(o.html).match(/.{1,76}/g) ?? []).join('\r\n');
  return [
    `From: ${de}`,
    `To: <${o.para}>`,
    `Subject: ${codificarCabecera(o.asunto)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${randomUUID()}@${dominio}>`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    cuerpo,
  ].join('\r\n');
}

export async function enviarPorSmtp(o: OpcionesSmtp): Promise<void> {
  const limite = o.tiempoMs ?? 15_000;
  const estricto = o.verificarCertificado !== false;
  const directo = o.directo ?? o.port === 465;
  const local = ['localhost', '127.0.0.1', '::1'].includes(o.host);

  let socket: Conexion = directo
    ? tls.connect({ host: o.host, port: o.port, servername: o.host, rejectUnauthorized: estricto, family: 4 } as tls.ConnectionOptions)
    : net.connect({ host: o.host, port: o.port, family: 4 });
  socket.setTimeout(limite, () => socket.destroy(new Error('El servidor de correo tardó demasiado en responder')));

  let lector = new Lector(socket);
  const decir = (linea: string) => socket.write(`${linea}\r\n`);
  const pedir = async (linea: string, aceptados: number[]): Promise<Respuesta> => {
    decir(linea);
    const r = await lector.leer();
    if (!aceptados.includes(r.codigo)) throw new Error(`SMTP ${r.codigo}: ${r.texto.split('\n')[0]}`);
    return r;
  };

  try {
    const saludo = await esperar(lector.leer(), limite, 'No hubo respuesta del servidor de correo');
    if (saludo.codigo !== 220) throw new Error(`SMTP ${saludo.codigo}: ${saludo.texto}`);

    let ehlo = await pedir('EHLO ecogest.local', [250]);

    if (!directo) {
      if (/STARTTLS/i.test(ehlo.texto)) {
        await pedir('STARTTLS', [220]);
        lector.soltar();
        socket = tls.connect({ socket: socket as net.Socket, servername: o.host, rejectUnauthorized: estricto });
        socket.setTimeout(limite, () => socket.destroy(new Error('El servidor de correo tardó demasiado en responder')));
        lector = new Lector(socket);
        ehlo = await pedir('EHLO ecogest.local', [250]);
      } else if (!local) {
        throw new Error('El servidor no ofrece conexión cifrada (STARTTLS); no se envían contraseñas sin cifrar');
      }
    }

    if (/AUTH[^\n]*PLAIN/i.test(ehlo.texto) || !/AUTH/i.test(ehlo.texto)) {
      await pedir(`AUTH PLAIN ${b64(`\0${o.usuario}\0${o.clave}`)}`, [235]);
    } else {
      await pedir('AUTH LOGIN', [334]);
      await pedir(b64(o.usuario), [334]);
      await pedir(b64(o.clave), [235]);
    }

    const remitente = separarRemitente(o.desde).correo;
    await pedir(`MAIL FROM:<${remitente}>`, [250]);
    await pedir(`RCPT TO:<${o.para}>`, [250, 251]);
    await pedir('DATA', [354]);

    const mensaje = construirMensaje(o).replace(/^\./gm, '..'); // "." al inicio de línea se duplica
    socket.write(`${mensaje}\r\n.\r\n`);
    const fin = await esperar(lector.leer(), limite, 'El servidor no confirmó el envío');
    if (fin.codigo !== 250) throw new Error(`SMTP ${fin.codigo}: ${fin.texto.split('\n')[0]}`);

    decir('QUIT');
  } finally {
    socket.destroy();
  }
}
