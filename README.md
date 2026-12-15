# EcoGest

Sistema web y móvil de gestión y valoración para una tienda de reciclaje.
La dueña administra materiales, precios, ventas y el estado de la tienda; los clientes consultan precios, simulan cuánto cobrarán y ven si la tienda está abierta.

- **Frontend:** React + TypeScript (Vite, Tailwind CSS, Recharts, jsPDF)
- **Backend:** NestJS + TypeScript
- **Base de datos:** PostgreSQL 16 (TypeORM)
- **Documentación de la API:** Swagger en `http://localhost:3000/api`

Para la defensa: **`GUIA_DEFENSA.md`** responde cada punto con el archivo y la línea donde está el código.

## Cómo iniciar sin fallas

Requisitos: Node.js 24 (o 22 reciente), PostgreSQL instalado y encendido, y una base de datos llamada `ecogest`.

1. Crea el archivo `backend/.env` a partir del ejemplo y completa la contraseña de PostgreSQL y una `JWT_SECRET`:
   ```
   copy backend\.env.example backend\.env
   ```
2. Haz doble clic en **`iniciar.bat`** (o ejecuta `node iniciar.mjs`).

El lanzador comprueba Node, las dependencias, el archivo `.env`, que PostgreSQL esté encendido (en Windows intenta encenderlo) y que los puertos 3000 y 5173 estén libres. Si algo falla, te dice qué hacer. Luego arranca todo y abre el navegador en `http://localhost:5173`.
Opciones: `node iniciar.mjs --liberar` (cierra procesos de Node que ocupen los puertos) y `--no-abrir`.

Para iniciar a mano, en dos terminales:
```
cd backend  &&  npm install  &&  npm run start:dev
cd frontend &&  npm install  &&  npm run dev
```

### Correo para recuperar contraseñas

Para que "Olvidé mi contraseña" envíe el correo, completa en `backend/.env` los datos de una cuenta de Gmail (necesita una "contraseña de aplicación"; los pasos están en `backend/.env.example`):
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=tucorreo@gmail.com
SMTP_PASS=la_contraseña_de_aplicacion
```
Sin esos datos, en desarrollo el enlace aparece solo en la consola donde corre el backend. `RECUPERACION_DEMO=true` lo mostraría en la página, pero es inseguro: cualquiera que conozca un correo podría cambiar su contraseña.

### Primer administrador

Agrega estas líneas a `backend/.env` y reinicia. Al arrancar se crea el administrador (o se le da el rol si el correo ya existe):
```
ADMIN_EMAIL=admin@ecogest.com
ADMIN_PASSWORD=Cambia#Esta2026
```
La contraseña debe ser fuerte. Cuando ya lo tengas creado, puedes borrar esas dos líneas.

### Errores frecuentes

| Mensaje | Causa y solución |
|---|---|
| `ECONNREFUSED ... 5432` | PostgreSQL está apagado. `Windows + R`, `services.msc`, busca "postgresql", Iniciar. |
| `password authentication failed` / `la autentificación password falló` | `DB_PASSWORD` de `backend/.env` no coincide con la de PostgreSQL. |
| `database "ecogest" does not exist` | Créala: `psql -U postgres -h localhost -c "CREATE DATABASE ecogest;"` |
| `EADDRINUSE ... 3000` | Hay otra terminal con el proyecto encendido. Ciérrala o usa `node iniciar.mjs --liberar`. |
| `Configuración incompleta en el archivo backend/.env` | Falta alguna variable; el mensaje lista cuáles. |
| `Verificación incorrecta` al ingresar | El CAPTCHA es de un solo uso: escribe los caracteres de la imagen nueva. |
| `npm run start:dev` dice que no encuentra `package.json` | Estás en la carpeta equivocada: entra a `backend` o `frontend`. |

## Requisitos del curso y dónde está cada uno

| # | Requisito | Dónde |
|---|---|---|
| 1 | Objetivo definido | Este documento |
| 2 | Menú | `frontend/src/Layout.tsx` (menú flotante; en el celular, botón desplegable) |
| 3 | CRUD con eliminación lógica | Materiales (`activo`) y ventas (`anulada`): `backend/src/materiales`, `backend/src/ventas` |
| 4, 5 | React y NestJS | `frontend/`, `backend/` |
| 6 | Validaciones | `class-validator` en todos los DTO del backend y validaciones en los formularios |
| 7 | Reporte en PDF | Pantalla Reportes: vista previa en ventana emergente con botón Descargar (`VistaPreviaPdf.tsx`, `reportePdf.ts`, jsPDF); listado en Materiales |
| 8 | Gráfico estadístico | Reportes y Estadísticas, solo para el administrador (Recharts) |
| 9 | Contraseña débil/intermedia/fuerte, encriptada | `backend/src/auth/password.util.ts` y bcrypt; en el registro, barra de fortaleza y lista de requisitos con check o X |
| 10 | Login, permisos y CAPTCHA | JWT con roles (administrador y usuario); CAPTCHA generado y validado en el servidor (`backend/src/auth/captcha`) |
| 11 | 3 intentos y bloqueo temporal | `auth.service.ts`: al tercer fallo se bloquea 5 minutos |
| 12 | Recuperar contraseña | `POST /auth/olvide` y `/auth/restablecer`: el enlace llega por correo, sirve una vez y vence en 15 minutos |
| 13 | Log de acceso | Tabla `logs_acceso` (usuario, IP, evento, navegador, fecha y hora). La pantalla Accesos muestra usuario, evento y fecha; IP y navegador quedan en la base y en `GET /logs` |
| 14 | Funciona en móvil | Diseño responsive (Tailwind), probado en 375 px y 768 px sin desbordes; para probar desde el celular: `npm run dev -- --host` |
| 15 | Swagger | `http://localhost:3000/api` (26 operaciones descritas, con ejemplos) |
| 16, 17 | GitHub, Telegram y sitio gratuito | **`PUBLICAR.md`** (paso a paso) y `render.yaml` (plano del backend en Render) |
| 18 | Docker | `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile` |
| 19 | Kubernetes | Carpeta `k8s/` (con su propio README) |
| 20 | Agente inteligente (opcional) | Asistente de chat flotante: `backend/src/agente/` y `frontend/src/Agente.tsx` (ver "Agente inteligente") |

### Agente inteligente (punto 20)

Botón **Asistente** (abajo a la derecha, en todas las pantallas). Responde en español sobre:
- precios vigentes de los materiales,
- cuánto se cobraría por una cantidad ("¿cuánto me pagan por 12 kg de cartón?"),
- si la tienda está abierta y cómo contactar a la dueña,
- y, **solo para el administrador**, un resumen de ventas y ganancias ("¿cuánto gané este mes?").

Cómo funciona (`POST /agente/chat`, documentado en Swagger):
- **Con `ANTHROPIC_API_KEY`**: un modelo de lenguaje decide qué *herramienta* usar (`consultar_precios`, `simular_pago`, `estado_tienda`, `resumen_ventas`) y redacta la respuesta con los datos reales. El modelo se elige con `ANTHROPIC_MODEL` (por defecto `claude-haiku-5-5`).
- **Sin clave, o si la API falla**: responde en *modo básico*, con reglas que usan las mismas herramientas. No necesita internet ni cuesta nada, y la pantalla lo indica.
- **Seguridad**: las herramientas son de solo lectura (el agente no puede crear, editar ni borrar); los permisos se comprueban en el servidor, así que un usuario no puede obtener ventas aunque se lo pida al modelo; hay un límite de 20 mensajes por minuto por usuario y el mensaje tiene máximo 500 caracteres.
- **Pruebas**: `cd backend && npm test` (`src/agente/agente.spec.ts`: reglas, permisos, ciclo con el modelo simulado, caída a reglas y límite).

### Cómo se protege la cuenta

- Las contraseñas se guardan con bcrypt; nunca en texto legible.
- El CAPTCHA es una imagen de un solo uso que vence en 3 minutos. En la base solo se guarda un hash de la respuesta. Es un CAPTCHA propio y sencillo: frena robots básicos, pero no reemplaza a reCAPTCHA o hCaptcha.
- El enlace de recuperación se envía **solo por correo** (nunca va en la respuesta de la API), se guarda hasheado, vence en 15 minutos y sirve una sola vez. La respuesta es la misma exista o no el correo, y hay un freno de 1 correo por minuto por cuenta y 10 solicitudes por hora por IP.
- Cada ingreso, salida, intento fallido, bloqueo y CAPTCHA fallido queda en el log de acceso.

## Variables de entorno

Todas están explicadas en `backend/.env.example`. Las principales: `DB_*` o `DATABASE_URL`, `JWT_SECRET`, `CAPTCHA_ACTIVO`, `PORT`, `CORS_ORIGIN`, `FRONTEND_URL`, `ADMIN_*`, `SMTP_*` (o `RESEND_API_KEY`) para el correo y `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` para el agente (opcionales).

`CAPTCHA_ACTIVO=false` solo sirve para desarrollo (por ejemplo, probar el login en Swagger sin la imagen). Para ver el CAPTCHA en Swagger, pega el valor de `imagen` de `GET /auth/captcha` en la barra de direcciones del navegador.

## Docker

```
copy .env.example .env        (completa DB_PASSWORD y JWT_SECRET)
docker compose up --build
```
Abre `http://localhost:8080`. Levanta PostgreSQL, el backend y el frontend (nginx), con datos persistentes. nginx reenvía `/servidor/` al backend, así que el navegador usa una sola dirección.

## Kubernetes

Lee `k8s/README.md`: construir las imágenes, `kubectl apply -f k8s/` y `kubectl port-forward svc/frontend 8080:80 -n ecogest`.

## Publicar

El paso a paso completo (GitHub, Neon, Render, Vercel y el mensaje de Telegram) está en **`PUBLICAR.md`**. Resumen:

**GitHub.** El `.gitignore` de la raíz excluye `.env` y `node_modules`: nunca subas tus contraseñas.
```
git init
git add .
git commit -m "EcoGest"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/ecogest.git
git push -u origin main
```
Después envía el enlace del repositorio, junto con el del sitio publicado, al inbox de Telegram que pide la tarea.

**Sitio gratuito (una opción posible).**
1. Base de datos: crea un proyecto en Neon o Supabase y copia la cadena de conexión.
2. Backend en Render (Web Service, carpeta `backend`, build `npm ci && npm run build`, start `node dist/main.js`) con las variables: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` y `FRONTEND_URL` (la dirección del frontend), `ADMIN_EMAIL`, `ADMIN_PASSWORD` y los `SMTP_*` del correo. Render asigna el puerto por su cuenta.
3. Frontend en Vercel o Netlify (carpeta `frontend`, build `npm run build`, salida `dist`) con `VITE_API_URL` apuntando al backend de Render.

En el plan gratuito de Render el servicio se duerme tras unos minutos sin uso: la primera petición tarda.

## Limitaciones conocidas

- Las tablas se crean y ajustan solas (`synchronize`). Es cómodo para el curso; en un sistema real se usarían migraciones (`DB_SYNC=false`).
- Para enviar correos hace falta una cuenta de correo con SMTP (por ejemplo Gmail con contraseña de aplicación) o una clave de Resend. Sin eso, la recuperación solo sirve en desarrollo, leyendo el enlace en la consola del backend.
- El freno de solicitudes por IP (solo en "Olvidé mi contraseña") vive en la memoria del servidor; el login se protege con el CAPTCHA y el bloqueo por cuenta.
