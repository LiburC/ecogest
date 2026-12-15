# Guía para la defensa de EcoGest

Respuestas a cada punto, con el archivo y las líneas donde está el código. Las líneas corresponden a esta versión del proyecto; si editas un archivo pueden moverse unas pocas.

## 1. Objetivo del trabajo

Sistema web y móvil para una tienda de reciclaje (la tienda de Doña Narda). Resuelve tres problemas:

- **Para el cliente:** ver qué materiales se reciben, a qué precio y con qué condiciones; calcular cuánto cobrará antes de ir; saber si la tienda está abierta y a qué número llamar.
- **Para la dueña (administradora):** administrar materiales y precios, registrar ventas, ver cuánto invirtió y cuánto ganó (reportes y estadísticas), y controlar quién entra al sistema.
- **Para la seguridad:** inicio de sesión con CAPTCHA, bloqueo por intentos fallidos, contraseñas encriptadas, recuperación por correo y registro de accesos.

## 2. Menú: en qué partes tiene

Está en `frontend/src/Layout.tsx` (líneas 42 a 62). Cambia según el rol. En el celular se convierte en un botón de tres rayas que despliega la lista.

| Rol | Opciones del menú |
|---|---|
| **Usuario** | Inicio, Precios, Simulador, Contacto |
| **Administrador** | Materiales, Ventas, Reportes, Accesos, Precios, Estadísticas, Mi tienda |

Además hay una barra superior con el estado de la tienda (abierta o cerrada), el teléfono de la dueña, el icono de perfil y el botón Cerrar sesión. Las pantallas de administrador están protegidas: si un usuario escribe la dirección a mano, el sistema lo devuelve al inicio (`Protegida` en `App.tsx`).

## 3. CRUD: dónde está

| Entidad | Backend | Frontend | Operaciones |
|---|---|---|---|
| **Materiales** | `backend/src/materiales/` | `frontend/src/pages/Materiales.tsx` | Crear, listar, editar, dar de baja y restaurar |
| **Ventas** | `backend/src/ventas/` | `frontend/src/pages/Ventas.tsx` | Registrar, listar, anular y restaurar |
| **Tienda** | `backend/src/tienda/` | `frontend/src/pages/MiTienda.tsx` | Ver y editar (dueña, teléfono, abierta o cerrada) |

El CRUD principal es el de **materiales**. Rutas: `POST /materiales`, `GET /materiales`, `PUT /materiales/:id`, `DELETE /materiales/:id` y `PATCH /materiales/:id/restaurar`. Solo el administrador puede crear, editar y dar de baja.

## 4. Código de la parte APP del frontend

El punto de entrada es `frontend/src/main.tsx` y la aplicación está en `frontend/src/App.tsx`. Define las rutas y quién puede entrar a cada una.

`frontend/src/main.tsx`:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

`frontend/src/App.tsx`:

```tsx
import type { ReactElement } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { getUsuario } from './api';
import Layout from './Layout';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Olvide from './pages/Olvide';
import Restablecer from './pages/Restablecer';
import Inicio from './pages/Inicio';
import Dashboard from './pages/Dashboard';
import Simulador from './pages/Simulador';
import Estadisticas from './pages/Estadisticas';
import Contacto from './pages/Contacto';
import Materiales from './pages/Materiales';
import MiTienda from './pages/MiTienda';
import Ventas from './pages/Ventas';
import Reportes from './pages/Reportes';
import Accesos from './pages/Accesos';

function Protegida({ children, admin = false }: { children: ReactElement; admin?: boolean }) {
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />;
  if (admin && getUsuario()?.rol !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function Portada() {
  return getUsuario()?.rol === 'admin' ? <Navigate to="/materiales" replace /> : <Inicio />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/olvide" element={<Olvide />} />
        <Route path="/restablecer" element={<Restablecer />} />
        <Route path="/" element={<Protegida><Layout /></Protegida>}>
          <Route index element={<Portada />} />
          <Route path="precios" element={<Dashboard />} />
          <Route path="simulador" element={<Simulador />} />
          <Route path="estadisticas" element={<Protegida admin><Estadisticas /></Protegida>} />
          <Route path="cotizados" element={<Navigate to="/" replace />} />
          <Route path="contacto" element={<Contacto />} />
          <Route path="materiales" element={<Protegida admin><Materiales /></Protegida>} />
          <Route path="ventas" element={<Protegida admin><Ventas /></Protegida>} />
          <Route path="reportes" element={<Protegida admin><Reportes /></Protegida>} />
          <Route path="tienda" element={<Protegida admin><MiTienda /></Protegida>} />
          <Route path="accesos" element={<Protegida admin><Accesos /></Protegida>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
```

Cómo leerlo: `Protegida` revisa que haya sesión (y que sea administrador cuando se indica `admin`); `Layout` es el marco con el menú, y dentro se dibuja la pantalla de cada ruta.

## 5. Tipo de eliminación: lógica

**Lógica.** Los registros no se borran: se marcan y dejan de mostrarse, así no se pierde el historial.

- **Materiales:** la columna `activo` (`backend/src/materiales/material.entity.ts`, línea 28). `DELETE /materiales/:id` solo cambia `activo` a `false`:

```ts
  async desactivar(id: number) {
    const m = await this.obtener(id);
    m.activo = false;
    await this.repo.save(m);
    return { mensaje: 'Material dado de baja (eliminación lógica)' };
  }

  async restaurar(id: number) {
    const m = await this.obtener(id);
    m.activo = true;
    await this.repo.save(m);
    return { mensaje: 'Material reactivado' };
  }
```

- **Ventas:** la columna `anulada` (`backend/src/ventas/venta.entity.ts`, línea 53). Una venta anulada sigue en la tabla pero no cuenta en los reportes:

```ts
  private async cambiarEstado(id: number, anulada: boolean) {
    const v = await this.repo.findOne({ where: { id } });
    if (!v) throw new NotFoundException('Venta no encontrada');
    v.anulada = anulada;
    await this.repo.save(v);
    return { mensaje: anulada ? 'Venta anulada' : 'Venta restaurada' };
  }

  anular(id: number) {
```

Para demostrarlo en la base: `SELECT id, nombre, activo FROM materiales;` muestra los dados de baja con `activo = f`.

Único borrado físico: los CAPTCHA vencidos de la tabla `captchas` (`backend/src/auth/captcha/captcha.service.ts`, líneas 37 y 67). Son datos temporales de seguridad, no registros del negocio.

## 6. En qué se hizo el código: TypeScript

**TypeScript** (no JavaScript puro) en las dos partes. El frontend usa archivos `.ts` y `.tsx`, y el backend archivos `.ts`; no hay ningún `.js` ni `.jsx` en las carpetas `src`. TypeScript es JavaScript con tipos: detecta errores antes de ejecutar (por ejemplo, usar un número donde va un texto). Para comprobarlo: `npx tsc --noEmit` en cada carpeta termina sin errores.

## 7. Dónde están las validaciones

Hay dos capas, y las dos validan lo mismo:

**Frontend** (antes de enviar al servidor):
- Atributos HTML en los campos: `required`, `type="email"`, `min`, `step`. Ejemplo en `frontend/src/pages/Materiales.tsx` (líneas 336 a 352):

```tsx
            <label className="mb-1 block text-sm font-semibold">Nombre</label>
            <input
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="mb-4 w-full rounded-xl border p-3"
            />

            {/* ...y el campo de precio, con tipo numérico, paso de centavos y mínimo 0: */}
                <label className="mb-1 block text-sm font-semibold">Precio (Bs)</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.precio}
```

- Contraseña: `frontend/src/contrasena.ts` (reglas) y `frontend/src/ReglasContrasena.tsx` (lista con check o X). El botón de Registrarme queda deshabilitado hasta que se cumplen todas.

```ts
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
```

- Otros formularios: `Ventas.tsx` (líneas 151 a 199), `Simulador.tsx`, `Login.tsx`, `MiTienda.tsx`.

**Backend** (la que de verdad protege, porque el frontend se puede saltar):
- Clases con `class-validator` en `backend/src/**/dto/*.dto.ts`. Ejemplo `auth/dto/auth.dto.ts`: `@IsEmail`, `@MinLength(8)`, `@MaxLength`. El `ValidationPipe` global (en `main.ts`) rechaza con error 400 lo que no cumpla.

## 8. Reporte PDF para descargar

- **Pantalla:** Reportes (`frontend/src/pages/Reportes.tsx`). El botón **Ver reporte en PDF** abre una ventana emergente con la vista previa de cómo quedará; arriba a la derecha está el botón **Descargar PDF**.
- **Ventana de vista previa:** `frontend/src/VistaPreviaPdf.tsx`.
- **Contenido del PDF:** `frontend/src/reportePdf.ts` (librerías `jspdf` y `jspdf-autotable`): título, periodo, totales, resumen por material, resumen por día y detalle de ventas.
- **Listado de materiales en PDF:** botón en la pantalla Materiales (administrador).
- El PDF se genera en el navegador, sin pasar por el servidor. Los datos vienen de `GET /ventas/reporte`.

## 9. Gráficos: a qué se refieren

Todos usan la librería `recharts` y salen de las ventas registradas:

| Pantalla | Gráfico | Qué muestra |
|---|---|---|
| Reportes | Barras | Ganancia por material |
| Estadísticas | Podio y ranking | Materiales más vendidos (por dinero) |
| Estadísticas | Dona | Qué porcentaje del total vendido aporta cada material |
| Estadísticas | Barras | Rentabilidad: cuánto se gana por cada Bs invertido |
| Estadísticas | Líneas | Dinero vendido y ganancia, día por día |

Estadísticas y Reportes solo las ve el administrador. Archivos: `frontend/src/pages/Estadisticas.tsx`, `frontend/src/pages/Reportes.tsx` y los cálculos en `frontend/src/estadisticas.ts`.

## 10. Validación de contraseña: débil, intermedia y fuerte

Se evalúa con **puntos** (1 punto por cada condición):

| Condición | Punto |
|---|---|
| 8 caracteres o más | 1 |
| 12 caracteres o más | 1 |
| Mayúsculas y minúsculas | 1 |
| Al menos un número | 1 |
| Al menos un símbolo | 1 |

**0 a 2 puntos = débil** (el servidor la rechaza), **3 o 4 = intermedia**, **5 = fuerte**.

Backend, `backend/src/auth/password.util.ts` (se usa en `auth.service.ts`, línea 49):

```ts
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
```

Frontend: `frontend/src/contrasena.ts` hace el mismo cálculo (probé 20 000 contraseñas al azar: el resultado coincide siempre con el del backend). La pantalla muestra una barra de fortaleza y, debajo, la lista de requisitos: un check verde si se cumple y una X roja si no.

**Encriptación:** se guarda con `bcryptjs` (`auth.service.ts`, método `register`); en la base aparece como `$2b$10$...`, no como texto legible. Es un hash de un solo sentido: ni siquiera el administrador puede ver la contraseña original.

## 11. CAPTCHA: ¿se usa una librería?

**No se usa ninguna librería de CAPTCHA** (ni reCAPTCHA ni hCaptcha): es un CAPTCHA propio, hecho solo con el módulo `crypto` de Node. Archivos en `backend/src/auth/captcha/`:

- `captcha.imagen.ts`: dibuja los 5 caracteres como una imagen SVG hecha de cuadritos, con giro, ruido y líneas. El SVG no contiene el texto como letras, así que un programa no puede leerlo directamente.
- `captcha.service.ts`: genera el desafío y lo valida.
- `captcha.entity.ts`: tabla `captchas`.

Cómo funciona: el frontend pide `GET /auth/captcha`; el servidor guarda solo el **hash** de la respuesta; el usuario escribe lo que ve; en `POST /auth/login` el servidor compara. Cada CAPTCHA sirve **una sola vez** (acierte o falle) y vence a los 3 minutos:

```ts
  /**
   * Comprueba la respuesta. El desafío se consume siempre (acierte o falle):
   * para volver a intentar hay que pedir una imagen nueva.
   */
  async validar(id?: string, respuesta?: string): Promise<boolean> {
    if (!this.activo) return true;
    if (!id || !respuesta) return false;

    const fila = await this.repo.findOne({ where: { id } });
    if (!fila) return false;

    // Si dos peticiones usan el mismo desafío a la vez, solo una lo consigue.
    const borrado = await this.repo.delete({ id });
    if (!borrado.affected) return false;
    if (fila.expira.getTime() < Date.now()) return false;

    const esperado = Buffer.from(fila.huella, 'hex');
    const recibido = Buffer.from(huella(id, respuesta), 'hex');
    return esperado.length === recibido.length && timingSafeEqual(esperado, recibido);
  }
}
```

Limitación para decir con honestidad: frena robots simples, pero un CAPTCHA profesional (reCAPTCHA, hCaptcha) es más difícil de vencer.

## 12. Intentos de inicio de sesión: dónde está el 5

Archivo `backend/src/auth/auth.service.ts`:

- **Línea 26:** `const MAX_INTENTOS = 3;` (cantidad de intentos).
- **Línea 27:** `const MINUTOS_BLOQUEO = 5;` (aquí está el **5**: minutos de bloqueo).
- **Líneas 103 a 113:** la lógica que bloquea.

```ts
const MAX_INTENTOS = 3;
const MINUTOS_BLOQUEO = 5;
```

```ts

    const ok = await bcrypt.compare(dto.password, u.password);
    if (!ok) {
      await this.logs.registrar({
        usuarioId: u.id, email: u.email, evento: 'ingreso_fallido', ...ctx,
      });
      u.intentosFallidos += 1;
      if (u.intentosFallidos >= MAX_INTENTOS) {
        u.bloqueadoHasta = new Date(Date.now() + MINUTOS_BLOQUEO * 60000);
        u.intentosFallidos = 0;
        await this.repo.save(u);
        throw new ForbiddenException(
          `Demasiados intentos. Cuenta bloqueada por ${MINUTOS_BLOQUEO} minutos.`,
        );
      }
      await this.repo.save(u);
      throw new UnauthorizedException(
        `Credenciales inválidas. Intentos restantes: ${MAX_INTENTOS - u.intentosFallidos}`,
      );
    }
```

Para cambiar el tiempo de bloqueo, modifica el número de la línea 27. En la base se ve en la tabla `usuarios`: `intentosFallidos` cuenta los fallos y `bloqueadoHasta` guarda hasta qué hora está bloqueada la cuenta.

## 13. Cómo funciona "Olvidé mi contraseña"

1. La persona escribe su correo en `/olvide` (`frontend/src/pages/Olvide.tsx`).
2. `POST /auth/olvide` (`auth.service.ts`, método `olvide`, línea 139) genera un código aleatorio de 32 bytes, guarda **solo su hash** en `usuarios.resetToken` y la hora de vencimiento en `resetExpira`.
3. El servidor **envía un correo** con el enlace (`backend/src/correo/`, por SMTP o Resend). El enlace **nunca** viaja en la respuesta de la API.
4. La persona abre el enlace del correo (`/restablecer?token=...`) y escribe la nueva contraseña (`Restablecer.tsx`, con la misma lista de requisitos).
5. `POST /auth/restablecer` verifica el código, el vencimiento y la fortaleza, guarda la nueva contraseña encriptada y **borra el código** (no se puede reutilizar). También desbloquea la cuenta.

Medidas de seguridad:
- Solo quien tiene acceso al **correo** puede cambiar la contraseña.
- El enlace vale **15 minutos** (línea 28) y sirve **una sola vez**.
- La respuesta es igual exista o no el correo (no revela qué usuarios hay).
- **1 correo por minuto por cuenta** (línea 29) y **10 solicitudes por hora por IP** (línea 36).
- En la base solo está el hash del código, así que ni con acceso a la base se puede armar el enlace.

Para que envíe correos de verdad hay que configurar `SMTP_*` en `backend/.env` (pasos con Gmail en `backend/.env.example`).

## 14. ¿Guarda la información? Cómo verlo en la base de datos

Abre una terminal y entra: `psql -U postgres -h localhost -d ecogest`. Luego:

```sql
\dt                                   -- lista las tablas
SELECT id, nombre, email, rol, left(password, 20) AS hash, "intentosFallidos", "bloqueadoHasta" FROM usuarios;
SELECT id, nombre, precio, unidad, activo FROM materiales ORDER BY id;
SELECT id, fecha, material, cantidad, "precioCompra", "precioVenta", ganancia, anulada FROM ventas ORDER BY id DESC LIMIT 10;
SELECT evento, email, ip, navegador, fecha FROM logs_acceso ORDER BY fecha DESC LIMIT 10;
SELECT * FROM tienda;
SELECT id, expira FROM captchas;       -- desafíos pendientes (sin la respuesta)
\q
```

Tablas: `usuarios`, `materiales`, `ventas`, `tienda`, `logs_acceso` y `captchas`. Para mostrarlo en la defensa: registra un usuario y ejecuta la consulta de `usuarios` (se ve el hash `$2b$10$...`); inicia sesión y consulta `logs_acceso` (aparece el ingreso con su IP y navegador).

Nota: la pantalla **Accesos** ya no muestra la IP ni el navegador, pero **siguen guardándose** en `logs_acceso` y el servidor los entrega en `GET /logs` (Swagger). El requisito 13 pide guardarlos; si te lo preguntan, muéstralos con la consulta de arriba.

## 15. ¿Funciona en móvil?

Sí, el diseño es responsive (Tailwind CSS):
- `frontend/index.html` (línea 6) declara la etiqueta `viewport`, necesaria para que el celular no reduzca la página.
- El menú pasa de barra horizontal a botón de tres rayas (`Layout.tsx`, clases `lg:flex` y `lg:hidden`).
- Las tablas se desplazan de lado dentro de su contenedor y las tarjetas se acomodan en 1, 2 o 3 columnas.

Cómo mostrarlo: en el navegador de la computadora presiona `F12` y activa el modo dispositivo (icono de celular). Para probar en un celular real, conéctalo a la misma red Wi-Fi, ejecuta `npm run dev -- --host` en `frontend` y abre la dirección `Network` que aparece.

## 16. Documentación de la API con Swagger

Sí. Con el backend encendido abre `http://localhost:3000/api`. Muestra las 24 rutas, con descripción y ejemplos, y permite probarlas. Para las protegidas: inicia sesión en `POST /auth/login`, copia el `access_token` y pulsa **Authorize**. Configuración en `backend/src/main.ts` (líneas 32 a 44):

```ts
  if (esVerdadero(config.get<string>('SWAGGER_ACTIVO'), true)) {
    const documento = new DocumentBuilder()
      .setTitle('EcoGest API')
      .setDescription(
        'API del sistema de gestión y valoración de una tienda de reciclaje. ' +
          'Para probar las rutas protegidas: inicia sesión en POST /auth/login, ' +
          'copia el access_token y pulsa "Authorize".',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, documento));
  }
```

Los ejemplos y descripciones están en los DTO (`@ApiProperty`) y en los controladores (`@ApiOperation`).

## 17. ¿Está subido a un sitio gratuito (Vercel, Neon)?

**Todavía no.** Lo que existe es la preparación: el backend lee `DATABASE_URL` con SSL (para Neon o Supabase), el puerto y el CORS se configuran por variables, y el frontend toma la dirección del backend de `VITE_API_URL`. Los archivos `frontend/vercel.json` y `frontend/public/_redirects` ya están listos. El paso a paso está en la sección "Publicar" del `README.md`:

1. Neon: crear el proyecto y copiar la cadena de conexión.
2. Backend en Render (o similar) con esas variables.
3. Frontend en Vercel con `VITE_API_URL` apuntando al backend.

Cuando lo publiques, envía al Telegram la dirección de GitHub y la del sitio.

## 18. ¿Funciona en Docker (Render)?

El proyecto incluye `docker-compose.yml`, `backend/Dockerfile` y `frontend/Dockerfile`. Con `docker compose up --build` levanta PostgreSQL, el backend y el frontend (en `http://localhost:8080`). El Dockerfile del backend también sirve para publicar en Render como servicio de tipo Docker.

Honestidad: estos archivos están revisados, pero yo no pude ejecutar Docker en mi entorno. Pruébalo en tu computadora antes de la defensa y, si algo falla, pásame el mensaje.

## 19. Implementación sobre Kubernetes

Carpeta `k8s/`, con su propio `k8s/README.md`:

| Archivo | Contenido |
|---|---|
| `00-namespace.yaml` | Espacio de nombres `ecogest` |
| `01-configuracion.yaml` | ConfigMap (datos normales) y Secret (contraseñas) |
| `10-postgres.yaml` | PostgreSQL con disco persistente |
| `20-backend.yaml` | API con comprobaciones de salud (`/salud`, `/salud/listo`) |
| `30-frontend.yaml` | React con nginx, 2 réplicas |

Comandos para mostrarlo: construir las imágenes, `kubectl apply -f k8s/`, `kubectl get pods -n ecogest`, `kubectl port-forward svc/frontend 8080:80 -n ecogest` y `kubectl scale deployment backend --replicas=3 -n ecogest`. Los manifiestos están validados por consistencia (etiquetas, puertos, claves), pero no pude ejecutar `kubectl` aquí: pruébalo con Docker Desktop (Kubernetes activado) o Minikube.

## Equivalencia con la numeración del enunciado (puntos 14 al 20)

Esta guía numera algunas preguntas distinto al enunciado. Para la defensa:

| Enunciado | Tema | Sección de esta guía |
|---|---|---|
| 14 | Funciona en móvil | 15 |
| 15 | Swagger | 16 |
| 16 | GitHub + Telegram | `PUBLICAR.md`, pasos 1 y 6 |
| 17 | Sitio gratuito | 17 y `PUBLICAR.md` |
| 18 | Docker | 18 |
| 19 | Kubernetes | 19 |
| 20 | Agente inteligente | La siguiente |

## 20. Agente inteligente (opcional)

**Qué es:** un asistente de chat (botón flotante) que consulta los datos reales de la tienda. Código: `backend/src/agente/` (herramientas, reglas, servicio, controlador) y `frontend/src/Agente.tsx`.

**Por qué es un "agente" y no un simple chat:** el modelo recibe una lista de herramientas (`consultar_precios`, `simular_pago`, `estado_tienda`, `resumen_ventas`), decide cuál usar, el servidor la ejecuta, y el modelo redacta la respuesta con el resultado. Puede encadenar varias herramientas (hasta 5 rondas).

**Preguntas probables:**
- *¿Y si no hay internet o no tienes saldo?* Responde en modo básico con reglas que usan las mismas herramientas; la pantalla muestra "Modo básico". Se prueba en `agente.spec.ts` ("si la API falla, cae al modo de reglas").
- *¿Puede borrar o cambiar datos?* No: todas las herramientas son de lectura.
- *¿Un cliente puede ver las ganancias?* No. La herramienta `resumen_ventas` ni se le ofrece al modelo y, además, el servidor la rechaza si el rol no es administrador (`agente.herramientas.ts`, método `ejecutar`).
- *¿Y si alguien intenta engañar al modelo (prompt injection)?* El peor caso está acotado por lo anterior: solo lectura y permisos en el servidor. Además hay límite de 20 mensajes/minuto y 500 caracteres por mensaje.
- *Demostración:* iniciar sesión como usuario y preguntar "¿cuánto me pagan por 12 kg de cartón?"; luego como administrador "¿cuánto gané este mes?".
