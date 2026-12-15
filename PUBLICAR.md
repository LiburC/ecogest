# Publicar EcoGest (puntos 16 y 17 de la tarea)

Todo está preparado; estos pasos los haces tú porque necesitan tus cuentas. Tiempo aproximado: 30 minutos.
**Nunca subas el archivo `.env`** (el `.gitignore` ya lo excluye).

## 1. GitHub (punto 16)

Crea un repositorio vacío en https://github.com/new llamado `ecogest` (público, sin README) y, en la carpeta del proyecto:

```
git init
git add .
git status          # comprueba que NO aparezca ningún .env ni node_modules
git commit -m "EcoGest"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/ecogest.git
git push -u origin main
```

## 2. Base de datos gratuita (Neon)

1. Crea un proyecto en https://neon.tech y copia la cadena de conexión (`postgresql://...?sslmode=require`).

## 3. Backend en Render (punto 17)

**Con el plano `render.yaml`:** en https://render.com elige *New > Blueprint*, selecciona tu repositorio y completa:
`DATABASE_URL` (Neon), `ADMIN_EMAIL`, `ADMIN_PASSWORD` (fuerte), y por ahora cualquier valor temporal en `CORS_ORIGIN` y `FRONTEND_URL`.
`RESEND_API_KEY` es para el correo de "Olvidé mi contraseña" (Render gratis bloquea el SMTP de Gmail; Resend envía por HTTPS). Crea una cuenta en https://resend.com, genera una API key y pégala. Con el remitente de prueba, Resend solo entrega al correo con el que te registraste.

Cuando termine, comprueba que abre `https://TU-API.onrender.com/salud` (debe decir `ok`) y `https://TU-API.onrender.com/api` (Swagger).

## 4. Frontend en Vercel

1. *Add New > Project*, elige el repositorio, **Root Directory: `frontend`**.
2. Variable de entorno: `VITE_API_URL` = `https://TU-API.onrender.com` (sin "/" al final).
3. Deploy. Copia la dirección que te da (`https://ecogest-xxxx.vercel.app`).

## 5. Conectar los dos

En Render > tu servicio > Environment, cambia `CORS_ORIGIN` y `FRONTEND_URL` por la dirección de Vercel (sin "/" al final) y guarda: se reinicia solo.
Abre la página de Vercel e inicia sesión con `ADMIN_EMAIL` y `ADMIN_PASSWORD`.

> El plan gratuito de Render duerme el servicio tras unos minutos sin uso: la primera petición tarda ~50 s. Ábrelo antes de presentar.

## 6. Mensaje al Telegram

Envía al inbox que pide la tarea un solo mensaje con ambas direcciones:

```
EcoGest - [Tu nombre]
GitHub: https://github.com/TU_USUARIO/ecogest
Sitio:  https://ecogest-xxxx.vercel.app
```
