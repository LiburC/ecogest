# EcoGest en Kubernetes

Esta carpeta despliega el sistema completo en un clúster local (Docker Desktop, Minikube o kind):

| Archivo | Qué crea |
|---|---|
| `00-namespace.yaml` | El espacio de nombres `ecogest` |
| `01-configuracion.yaml` | ConfigMap (datos normales) y Secret (contraseñas) |
| `10-postgres.yaml` | PostgreSQL con disco persistente (PVC) y su Service |
| `20-backend.yaml` | La API de NestJS, con comprobaciones de salud |
| `30-frontend.yaml` | React servido por nginx (2 réplicas), expuesto con NodePort |

El navegador solo habla con el frontend; nginx reenvía `/servidor/...` al backend. Por eso hay una única dirección de entrada.

## Antes de empezar

1. Edita `01-configuracion.yaml` y cambia las contraseñas del Secret (`DB_PASSWORD`, `JWT_SECRET`, `ADMIN_PASSWORD`).
   Para que "Olvidé mi contraseña" envíe el correo, completa también `SMTP_USER` (ConfigMap) y `SMTP_PASS` (Secret) con una cuenta de Gmail y su contraseña de aplicación (ver `backend/.env.example`). Si no vas a usar correo, deja `SMTP_HOST` vacío.
2. Ten Docker y un clúster de Kubernetes funcionando (por ejemplo, activa Kubernetes en Docker Desktop).

## Paso 1: construir las imágenes

Desde la carpeta principal del proyecto:

```
docker build -t ecogest-backend:latest ./backend
docker build -t ecogest-frontend:latest ./frontend
```

Según tu clúster, hay que hacerlas visibles para Kubernetes:

- **Docker Desktop (Kubernetes activado):** no hace falta nada más.
- **Minikube:** `minikube image load ecogest-backend:latest` y `minikube image load ecogest-frontend:latest`
- **kind:** `kind load docker-image ecogest-backend:latest ecogest-frontend:latest`

## Paso 2: desplegar

```
kubectl apply -f k8s/
kubectl get pods -n ecogest --watch
```

Espera a que `postgres`, `backend` y `frontend` queden en `Running` y `1/1`. El backend puede reiniciarse una o dos veces mientras PostgreSQL termina de arrancar: es normal.

## Paso 3: abrir el sistema

```
kubectl port-forward svc/frontend 8080:80 -n ecogest
```

Abre http://localhost:8080 e ingresa con `ADMIN_EMAIL` y `ADMIN_PASSWORD` del archivo de configuración.
(En Minikube también sirve `minikube service frontend -n ecogest`.)

## Comandos útiles para la presentación

```
kubectl get all -n ecogest                                   # todo lo creado
kubectl logs deploy/backend -n ecogest                       # registros del backend
kubectl scale deployment backend --replicas=3 -n ecogest     # escalar el backend a 3 copias
kubectl delete pod -l app=backend -n ecogest                 # Kubernetes lo vuelve a crear solo
kubectl delete -f k8s/                                       # borrar todo (incluye los datos)
```

Escalar el backend funciona porque el CAPTCHA se guarda en PostgreSQL y no en la memoria de cada copia.

## Si algo no arranca

- `ImagePullBackOff` o `ErrImagePull`: Kubernetes no encuentra la imagen. Repite el Paso 1 (incluida la parte de `load`).
- Backend en `CrashLoopBackOff`: mira `kubectl logs deploy/backend -n ecogest`. Casi siempre es una contraseña distinta entre `DB_PASSWORD` y la que ya tenía el disco de PostgreSQL; si es la primera vez, borra con `kubectl delete -f k8s/` y vuelve a aplicar.
- No puedes entrar con el administrador: revisa en los registros del backend si dice "Administrador inicial creado".
