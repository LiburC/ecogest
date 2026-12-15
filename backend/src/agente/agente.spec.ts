import { AgenteHerramientas } from './agente.herramientas.js';
import { AgenteService } from './agente.service.js';
import { responderPorReglas } from './agente.reglas.js';
import { Rol } from '../auth/usuario.entity.js';

const MATERIALES = [
  { id: 1, nombre: 'Cartón', precio: 0.8, unidad: 'kg', condiciones: 'Seco', activo: true },
  { id: 2, nombre: 'Botellas PET', precio: 2.5, unidad: 'kg', condiciones: null, activo: true },
  { id: 3, nombre: 'Aluminio', precio: 9, unidad: 'kg', condiciones: null, activo: true },
];
const materiales = { listar: async () => MATERIALES } as never;
const tienda = { obtener: async () => ({ abierto: false, duena: 'Doña Rosa', telefono: '70000000', proximaApertura: 'lunes 8:00' }) } as never;
const reporteVentas = vi.fn(async () => ({
  totales: { ventas: 3, ingreso: 120, costo: 80, ganancia: 40, porcentaje: 50 },
  porMaterial: [{ material: 'Aluminio', cantidad: 10, unidad: 'kg', ganancia: 30 }],
}));
const ventas = { reporte: reporteVentas } as never;
const h = new AgenteHerramientas(materiales, tienda, ventas);

describe('Agente por reglas', () => {
  it('calcula el total de un material con tildes y plurales', async () => {
    expect(await responderPorReglas('¿Cuánto me pagan por 12 kilos de carton?', Rol.USUARIO, h)).toContain('Bs 9.60');
    expect(await responderPorReglas('vendo 3,5 de botella', Rol.USUARIO, h)).toContain('Bs 8.75');
  });
  it('da el precio sin cantidad y la lista completa', async () => {
    expect(await responderPorReglas('precio del aluminio', Rol.USUARIO, h)).toContain('Bs 9.00 por kg');
    const lista = await responderPorReglas('lista de precios', Rol.USUARIO, h);
    expect(lista).toContain('Cartón') && expect(lista).toContain('Aluminio');
  });
  it('informa el estado de la tienda', async () => {
    const r = await responderPorReglas('¿está abierta la tienda?', Rol.USUARIO, h);
    expect(r).toContain('cerrada');
    expect(r).toContain('lunes 8:00');
    expect(r).toContain('70000000');
  });
  it('un usuario NO obtiene ventas; el administrador sí', async () => {
    reporteVentas.mockClear();
    expect(await responderPorReglas('¿cuánto gané este mes?', Rol.USUARIO, h)).toContain('solo');
    expect(reporteVentas).not.toHaveBeenCalled();
    const r = await responderPorReglas('¿cuánto gané este mes?', Rol.ADMIN, h);
    expect(r).toContain('Bs 40.00');
    expect(reporteVentas).toHaveBeenCalledOnce();
  });
  it('material inexistente y frase desconocida', async () => {
    expect(await responderPorReglas('cuéntame un chiste', Rol.USUARIO, h)).toContain('No estoy seguro');
  });
});

describe('Herramientas', () => {
  it('resumen_ventas se rechaza a un usuario aunque el modelo lo pida', async () => {
    reporteVentas.mockClear();
    expect(await h.ejecutar('resumen_ventas', {}, Rol.USUARIO)).toHaveProperty('error');
    expect(reporteVentas).not.toHaveBeenCalled();
  });
  it('el usuario no recibe la definición de resumen_ventas', () => {
    expect(h.definiciones(Rol.USUARIO).map((d) => d.name)).not.toContain('resumen_ventas');
    expect(h.definiciones(Rol.ADMIN).map((d) => d.name)).toContain('resumen_ventas');
  });
  it('valida la cantidad', async () => {
    expect(await h.simularPago('cartón', -3)).toHaveProperty('error');
    expect(await h.simularPago('oro', 3)).toHaveProperty('error');
  });
});

describe('AgenteService', () => {
  const config = (clave: string) => ({ get: (k: string) => (k === 'ANTHROPIC_API_KEY' ? clave : undefined) }) as never;
  afterEach(() => vi.unstubAllGlobals());

  it('sin clave responde por reglas', async () => {
    const s = new AgenteService(config(''), h);
    const r = await s.conversar(1, Rol.USUARIO, 'precio del cartón');
    expect(r.modo).toBe('reglas');
    expect(r.respuesta).toContain('Bs 0.80');
  });

  it('con clave: el modelo pide una herramienta, se ejecuta y se devuelve el texto final', async () => {
    const llamadas: { messages: unknown[] }[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: { body: string }) => {
      const body = JSON.parse(init.body);
      llamadas.push(body);
      const json = llamadas.length === 1
        ? { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'simular_pago', input: { material: 'aluminio', cantidad: 2 } }] }
        : { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Te pagarían Bs 18.00.' }] };
      return { ok: true, status: 200, json: async () => json };
    }));
    const s = new AgenteService(config('sk-test'), h);
    const r = await s.conversar(2, Rol.USUARIO, '¿cuánto por 2 kg de aluminio?');
    expect(r).toEqual({ respuesta: 'Te pagarían Bs 18.00.', modo: 'ia' });
    const segunda = JSON.stringify(llamadas[1].messages);
    expect(segunda).toContain('tool_result');
    expect(segunda).toContain('18');
  });

  it('si la API falla, cae al modo de reglas', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 401, json: async () => ({}) })));
    const s = new AgenteService(config('sk-mala'), h);
    const r = await s.conversar(3, Rol.USUARIO, 'precio del aluminio');
    expect(r.modo).toBe('reglas');
    expect(r.respuesta).toContain('Bs 9.00');
  });

  it('limita a 20 mensajes por minuto', async () => {
    const s = new AgenteService(config(''), h);
    for (let i = 0; i < 20; i++) await s.conversar(9, Rol.USUARIO, 'hola');
    await expect(s.conversar(9, Rol.USUARIO, 'hola')).rejects.toThrow(/muy rápido/);
  });
});
