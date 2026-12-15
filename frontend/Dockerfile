# ---------- 1) Compilar la aplicación ----------
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Con nginx delante, el backend se alcanza en /servidor. Para un hosting, pásalo al construir:
#   docker build --build-arg VITE_API_URL=https://mi-backend.onrender.com .
ARG VITE_API_URL=/servidor
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---------- 2) Servirla con nginx ----------
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
