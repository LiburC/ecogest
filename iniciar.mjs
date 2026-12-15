#!/usr/bin/env node
/**
 * Arranca EcoGest (backend + frontend) revisando antes lo que suele fallar:
 *   - versión de Node, dependencias instaladas y archivo backend/.env
 *   - PostgreSQL encendido (intenta encenderlo en Windows)
 *   - puertos 3000 y 5173 libres
 * Si algo falla, explica en español qué hacer.
 *
 * Uso:  node iniciar.mjs            (o doble clic en iniciar.bat)
 *       node iniciar.mjs --liberar  (cierra procesos de Node que ocupen los puertos)
 *       node iniciar.mjs --no-abrir (no abre el navegador)
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const BACKEND = path.join(RAIZ, 'backend');
const FRONTEND = path.join(RAIZ, 'frontend');
const ES_WINDOWS = process.platform === 'win32';
const args = new Set(process.argv.slice(2));

const PUERTO_API = 3000;
const PUERTO_WEB = 5173;

const verde = (t) => `\x1b[32m${t}\x1b[0m`;
const rojo = (t) => `\x1b[31m${t}\x1b[0m`;
const amarillo = (t) => `\x1b[33m${t}\x1b[0m`;
const cian = (t) => `\x1b[36m${t}\x1b[0m`;
const ok = (t) => console.log(`${verde('[ok]')} ${t}`);
const aviso = (t) => console.log(`${amarillo('[!]')} ${t}`);
const error = (t) => console.log(`${rojo('[x]')} ${t}`);

function terminar(mensajes) {
  console.log('');
  for (const m of mensajes) console.log(m);
  console.log('');
  process.exit(1);
}

// ---------- utilidades ----------
function puertoAbierto(puerto, host = '127.0.0.1', espera = 1500) {
  return new Promise((resolver) => {
    const s = net.connect({ port: puerto, host });
    const fin = (v) => { s.destroy(); resolver(v); };
    s.setTimeout(espera, () => fin(false));
    s.once('connect', () => fin(true));
    s.once('error', () => fin(false));
  });
}

function puertoLibre(puerto) {
  return new Promise((resolver) => {
    const srv = net.createServer();
    srv.once('error', () => resolver(false));
    srv.once('listening', () => srv.close(() => resolver(true)));
    srv.listen(puerto, '0.0.0.0');
  });
}

function pidsEnPuerto(puerto) {
  if (ES_WINDOWS) {
    const r = spawnSync('netstat', ['-ano', '-p', 'TCP'], { encoding: 'utf8' });
    const pids = new Set();
    for (const linea of (r.stdout ?? '').split('\n')) {
      if (linea.includes('LISTENING') && new RegExp(`[:.]${puerto}\\s`).test(linea)) {
        const pid = linea.trim().split(/\s+/).pop();
        if (pid && /^\d+$/.test(pid)) pids.add(pid);
      }
    }
    return [...pids];
  }
  const r = spawnSync('sh', ['-c', `lsof -ti tcp:${puerto} -sTCP:LISTEN 2>/dev/null`], { encoding: 'utf8' });
  return (r.stdout ?? '').split('\n').filter(Boolean);
}

function nombreProceso(pid) {
  if (ES_WINDOWS) {
    const r = spawnSync('tasklist', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'], { encoding: 'utf8' });
    return (r.stdout ?? '').split(',')[0]?.replace(/"/g, '').trim() || 'desconocido';
  }
  const r = spawnSync('ps', ['-p', pid, '-o', 'comm='], { encoding: 'utf8' });
  return (r.stdout ?? '').trim() || 'desconocido';
}

function matar(pid) {
  if (ES_WINDOWS) spawnSync('taskkill', ['/PID', String(pid), '/T', '/F']);
  else { try { process.kill(Number(pid), 'SIGTERM'); } catch { /* ya terminó */ } }
}

function leerEnv(ruta) {
  const datos = {};
  for (const linea of readFileSync(ruta, 'utf8').split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Za-z_][\w.]*)\s*=\s*(.*?)\s*$/);
    if (m && !linea.trim().startsWith('#')) datos[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return datos;
}

function npm(argumentos, cwd) {
  return spawnSync(ES_WINDOWS ? 'npm.cmd' : 'npm', argumentos, { cwd, stdio: 'inherit', shell: ES_WINDOWS });
}

// ---------- 1. revisiones previas ----------
console.log(cian('\nEcoGest: revisando que todo esté listo...\n'));

const [mayor] = process.versions.node.split('.').map(Number);
if (mayor < 20) terminar([error(`Tienes Node ${process.versions.node} y se necesita Node 20 o superior.`) ?? '', 'Descarga la versión LTS desde https://nodejs.org']);
ok(`Node ${process.versions.node}`);

for (const [nombre, carpeta] of [['backend', BACKEND], ['frontend', FRONTEND]]) {
  if (!existsSync(path.join(carpeta, 'package.json'))) {
    terminar([rojo(`No encuentro la carpeta ${nombre}. Ejecuta este archivo desde la carpeta principal del proyecto.`)]);
  }
  if (!existsSync(path.join(carpeta, 'node_modules'))) {
    aviso(`Faltan las dependencias de ${nombre}. Instalando (puede tardar unos minutos)...`);
    const r = npm(['install'], carpeta);
    if (r.status !== 0) terminar([rojo(`No se pudieron instalar las dependencias de ${nombre}. Revisa tu conexión a internet.`)]);
  }
  ok(`Dependencias de ${nombre}`);
}

const rutaEnv = path.join(BACKEND, '.env');
if (!existsSync(rutaEnv)) {
  terminar([
    rojo('Falta el archivo backend/.env (ahí van la contraseña de la base de datos y la clave secreta).'),
    'Cópialo desde el ejemplo y complétalo:',
    ES_WINDOWS ? '   copy backend\\.env.example backend\\.env' : '   cp backend/.env.example backend/.env',
  ]);
}
const env = leerEnv(rutaEnv);
ok('Archivo backend/.env');
if (!env.JWT_SECRET || env.JWT_SECRET.length < 16) {
  terminar([rojo('JWT_SECRET falta o es muy corta en backend/.env (mínimo 16 caracteres).')]);
}

// ---------- 2. PostgreSQL ----------
let host = env.DB_HOST || 'localhost';
let puertoDb = Number(env.DB_PORT || 5432);
if (env.DATABASE_URL) {
  try { const u = new URL(env.DATABASE_URL); host = u.hostname; puertoDb = Number(u.port || 5432); } catch { /* se deja el valor por defecto */ }
}
const esLocal = ['localhost', '127.0.0.1', '::1'].includes(host);
const hostPrueba = host === 'localhost' ? '127.0.0.1' : host;

if (!(await puertoAbierto(puertoDb, hostPrueba, 3000))) {
  if (esLocal && ES_WINDOWS) {
    aviso('PostgreSQL no responde. Intentando encenderlo...');
    const lista = spawnSync('sc', ['query', 'state=', 'all'], { encoding: 'utf8' }).stdout ?? '';
    const servicio = (lista.match(/SERVICE_NAME:\s*(postgresql[^\s]*)/i) ?? [])[1] ?? 'postgresql-x64-16';
    const r = spawnSync('net', ['start', servicio], { encoding: 'utf8', shell: true });
    if (r.status === 0) await new Promise((res) => setTimeout(res, 3000));
    if (!(await puertoAbierto(puertoDb, hostPrueba, 3000))) {
      terminar([
        error(`PostgreSQL sigue apagado (servicio "${servicio}").`) ?? '',
        'Enciéndelo así:',
        '   1. Presiona Windows + R, escribe  services.msc  y Enter',
        `   2. Busca "${servicio}", clic derecho y "Iniciar"`,
        '   (o abre CMD como administrador y escribe:  net start ' + servicio + ')',
        'Si no arranca, el motivo está en C:\\Program Files\\PostgreSQL\\16\\data\\log',
      ]);
    }
  } else {
    terminar([
      error(`No se puede conectar a PostgreSQL en ${host}:${puertoDb}.`) ?? '',
      esLocal ? 'Enciende el servicio de PostgreSQL de tu computadora y vuelve a intentar.' : 'Revisa DATABASE_URL o DB_HOST en backend/.env y tu conexión a internet.',
    ]);
  }
}
ok(`PostgreSQL responde en ${host}:${puertoDb}`);

// ---------- 3. puertos ----------
for (const [puerto, nombre] of [[PUERTO_API, 'el backend'], [PUERTO_WEB, 'el frontend']]) {
  if (await puertoLibre(puerto)) { ok(`Puerto ${puerto} libre (${nombre})`); continue; }
  const pids = pidsEnPuerto(puerto);
  const detalle = pids.map((p) => `${p} (${nombreProceso(p)})`).join(', ') || 'otro programa';
  if (args.has('--liberar')) {
    for (const p of pids) {
      if (/node/i.test(nombreProceso(p))) { matar(p); aviso(`Cerré el proceso ${p} que ocupaba el puerto ${puerto}.`); }
    }
    await new Promise((res) => setTimeout(res, 1000));
    if (await puertoLibre(puerto)) continue;
  }
  terminar([
    error(`El puerto ${puerto} (${nombre}) ya está en uso por: ${detalle}.`) ?? '',
    'Casi siempre es otra terminal con el proyecto ya encendido. Opciones:',
    '   - Cierra esa otra terminal (Ctrl + C), o',
    '   - Ejecuta:  node iniciar.mjs --liberar   (cierra los procesos de Node que ocupan los puertos)',
  ]);
}

// ---------- 4. arrancar ----------
console.log(cian('\nArrancando...\n'));
const hijos = [];
let apagando = false;
let avisoDadoPara = new Set();

function consejo(texto) {
  const reglas = [
    [/ECONNREFUSED/, 'ECONNREFUSED', 'El backend no logra conectarse a PostgreSQL. Revisa que el servicio esté encendido.'],
    [/password authentication failed|autentificación password falló/i, 'PASSWORD', 'La contraseña de PostgreSQL en backend/.env (DB_PASSWORD) no es la correcta.'],
    [/database "[^"]+" does not exist|no existe la base de datos/i, 'NODB', 'La base de datos no existe. Créala con:  psql -U postgres -h localhost -c "CREATE DATABASE ecogest;"'],
    [/EADDRINUSE/, 'PUERTO', 'Un puerto ya está ocupado. Cierra la otra terminal o usa:  node iniciar.mjs --liberar'],
    [/Configuración incompleta/, 'ENV', 'Falta completar backend/.env (mira los puntos que se listan arriba).'],
  ];
  for (const [regex, clave, mensaje] of reglas) {
    if (regex.test(texto) && !avisoDadoPara.has(clave)) {
      avisoDadoPara.add(clave);
      console.log(`\n${amarillo('Sugerencia:')} ${mensaje}\n`);
    }
  }
}

function lanzar(etiqueta, color, carpeta, script) {
  const hijo = spawn(ES_WINDOWS ? 'npm.cmd' : 'npm', ['run', script], {
    cwd: carpeta, shell: ES_WINDOWS, detached: !ES_WINDOWS, env: { ...process.env, FORCE_COLOR: '1' },
  });
  const imprimir = (buf) => {
    const texto = buf.toString();
    for (const linea of texto.split(/\r?\n/)) if (linea.trim()) console.log(`${color(`[${etiqueta}]`)} ${linea}`);
    consejo(texto);
  };
  hijo.stdout.on('data', imprimir);
  hijo.stderr.on('data', imprimir);
  hijo.on('exit', (codigo) => {
    if (!apagando) {
      console.log(`${rojo(`[${etiqueta}]`)} se detuvo (código ${codigo}). Revisa los mensajes de arriba.`);
      apagar(1);
    }
  });
  hijos.push(hijo);
}

function apagar(codigo = 0) {
  if (apagando) return;
  apagando = true;
  console.log('\nApagando EcoGest...');
  for (const h of hijos) {
    if (ES_WINDOWS) spawnSync('taskkill', ['/PID', String(h.pid), '/T', '/F']);
    else { try { process.kill(-h.pid, 'SIGTERM'); } catch { /* ya terminó */ } }
  }
  setTimeout(() => process.exit(codigo), 800);
}
process.on('SIGINT', () => apagar(0));
process.on('SIGTERM', () => apagar(0));

lanzar('API', cian, BACKEND, 'start:dev');
lanzar('WEB', verde, FRONTEND, 'dev');

// ---------- 5. esperar a que responda y abrir el navegador ----------
const inicio = Date.now();
let apiLista = false;
while (!apagando && Date.now() - inicio < 120_000) {
  await new Promise((res) => setTimeout(res, 2000));
  try {
    const r = await fetch(`http://127.0.0.1:${PUERTO_API}/salud/listo`, { signal: AbortSignal.timeout(2000) });
    if (r.ok && (await puertoAbierto(PUERTO_WEB))) { apiLista = true; break; }
  } catch { /* todavía arrancando */ }
}
if (apiLista) {
  const url = `http://localhost:${PUERTO_WEB}`;
  console.log(`\n${verde('Todo listo.')}`);
  console.log(`   Sistema:      ${url}`);
  console.log(`   Documentación: http://localhost:${PUERTO_API}/api`);
  console.log('   Para apagar todo: Ctrl + C\n');
  if (!args.has('--no-abrir')) {
    if (ES_WINDOWS) spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', detached: true }).unref();
    else if (process.platform === 'darwin') spawn('open', [url], { stdio: 'ignore', detached: true }).unref();
  }
} else if (!apagando) {
  console.log(`\n${amarillo('Pasaron 2 minutos y el sistema aún no responde.')} Revisa los mensajes de arriba.`);
}
