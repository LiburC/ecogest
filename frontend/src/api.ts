import axios from 'axios';

// En desarrollo apunta al backend local. En Docker/Kubernetes se usa "/servidor" (nginx lo reenvía)
// y en un hosting se define VITE_API_URL con la dirección pública del backend.
const base = String(import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

export const api = axios.create({ baseURL: base });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Si la sesión expiró (el token dura 1 hora), vuelve al login.
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error: { response?: { status?: number }; config?: { url?: string } }) => {
    const esAuth = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !esAuth && localStorage.getItem('token')) {
      localStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export type Usuario = {
  id: number;
  nombre: string;
  email: string;
  rol: 'usuario' | 'admin';
};

export type Material = {
  id: number;
  nombre: string;
  precio: number;
  unidad: string;
  condiciones: string | null;
  imagen: string | null;
  activo: boolean;
};

export type Tienda = {
  id: number;
  duena: string;
  telefono: string;
  abierto: boolean;
  proximaApertura: string | null;
};

export function getUsuario(): Usuario | null {
  const raw = localStorage.getItem('usuario');
  return raw ? (JSON.parse(raw) as Usuario) : null;
}

export function mensajeError(e: unknown): string {
  const m = (e as { response?: { data?: { message?: string | string[] } } })
    .response?.data?.message;
  if (Array.isArray(m)) return m.join('. ');
  return m ?? 'No se pudo conectar con el servidor';
}
export type Venta = {
  id: number;
  fecha: string;
  materialId: number;
  material: string;
  unidad: string;
  cantidad: number;
  precioCompra: number;
  precioVenta: number;
  costoTotal: number;
  ventaTotal: number;
  ganancia: number;
  cliente: string | null;
  nota: string | null;
  anulada: boolean;
};

export type Resumen = {
  ventas: number;
  cantidad: number;
  costo: number;
  ingreso: number;
  ganancia: number;
  porcentaje: number;
};

export type Reporte = {
  desde: string | null;
  hasta: string | null;
  totales: Resumen;
  porMaterial: (Resumen & { materialId: number; material: string; unidad: string })[];
  porDia: (Resumen & { fecha: string })[];
  ventas: Venta[];
};

export type DesafioCaptcha =
  | { activo: false }
  | { activo: true; captchaId: string; imagen: string };

export type LogAcceso = {
  id: number;
  usuarioId: number | null;
  email: string;
  ip: string;
  evento: string;
  navegador: string;
  fecha: string;
};
