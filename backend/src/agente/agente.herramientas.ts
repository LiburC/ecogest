import { Injectable } from '@nestjs/common';
import { MaterialesService } from '../materiales/materiales.service.js';
import { TiendaService } from '../tienda/tienda.service.js';
import { VentasService } from '../ventas/ventas.service.js';
import { Rol } from '../auth/usuario.entity.js';

/** Quita tildes y mayúsculas para comparar textos ("Cartón" = "carton"). */
export const normalizar = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export type Periodo = 'hoy' | 'semana' | 'mes' | 'todo';

export type DefinicionHerramienta = {
  name: string;
  description: string;
  input_schema: { type: 'object'; properties: Record<string, unknown>; required?: string[] };
};

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Las "manos" del agente: funciones de SOLO LECTURA sobre los datos de la tienda.
 * El agente no puede crear, editar ni borrar nada. Además cada herramienta vuelve a
 * comprobar el rol aquí, en el servidor, aunque el modelo pidiera usarla.
 */
@Injectable()
export class AgenteHerramientas {
  constructor(
    private readonly materiales: MaterialesService,
    private readonly tienda: TiendaService,
    private readonly ventas: VentasService,
  ) {}

  definiciones(rol: Rol): DefinicionHerramienta[] {
    const comunes: DefinicionHerramienta[] = [
      {
        name: 'consultar_precios',
        description:
          'Consulta los precios vigentes (en bolivianos, Bs) de los materiales que compra la tienda. ' +
          'Sin parámetros devuelve todos; con "busqueda" filtra por nombre.',
        input_schema: {
          type: 'object',
          properties: { busqueda: { type: 'string', description: 'Parte del nombre, por ejemplo "carton".' } },
        },
      },
      {
        name: 'simular_pago',
        description: 'Calcula cuánto se cobra por una cantidad de un material al precio vigente.',
        input_schema: {
          type: 'object',
          properties: {
            material: { type: 'string', description: 'Nombre del material.' },
            cantidad: { type: 'number', description: 'Kilos (o unidades) a vender.' },
          },
          required: ['material', 'cantidad'],
        },
      },
      {
        name: 'estado_tienda',
        description: 'Dice si la tienda está abierta, cuándo abre de nuevo y cómo contactar a la dueña.',
        input_schema: { type: 'object', properties: {} },
      },
    ];
    if (rol !== Rol.ADMIN) return comunes;
    return [
      ...comunes,
      {
        name: 'resumen_ventas',
        description:
          'Resumen de ventas del negocio (solo administrador): ingresos, costos, ganancia y los materiales que más ganancia dejan.',
        input_schema: {
          type: 'object',
          properties: {
            periodo: { type: 'string', enum: ['hoy', 'semana', 'mes', 'todo'], description: 'Por defecto "mes".' },
          },
        },
      },
    ];
  }

  async ejecutar(nombre: string, entrada: Record<string, unknown>, rol: Rol): Promise<unknown> {
    switch (nombre) {
      case 'consultar_precios':
        return this.consultarPrecios(typeof entrada.busqueda === 'string' ? entrada.busqueda : '');
      case 'simular_pago':
        return this.simularPago(String(entrada.material ?? ''), Number(entrada.cantidad));
      case 'estado_tienda':
        return this.estadoTienda();
      case 'resumen_ventas':
        if (rol !== Rol.ADMIN) return { error: 'Solo el administrador puede consultar las ventas.' };
        return this.resumenVentas((entrada.periodo as Periodo | undefined) ?? 'mes');
      default:
        return { error: `Herramienta desconocida: ${nombre}` };
    }
  }

  async consultarPrecios(busqueda = '') {
    const activos = await this.materiales.listar(false);
    const q = normalizar(busqueda);
    const lista = activos
      .filter((m) => !q || normalizar(m.nombre).includes(q) || q.includes(normalizar(m.nombre)))
      .map((m) => ({ material: m.nombre, precio: Number(m.precio), unidad: m.unidad, condiciones: m.condiciones }));
    return lista.length > 0 ? { moneda: 'Bs', materiales: lista } : { moneda: 'Bs', materiales: [], aviso: 'No hay materiales que coincidan.' };
  }

  async simularPago(material: string, cantidad: number) {
    if (!Number.isFinite(cantidad) || cantidad <= 0) return { error: 'La cantidad debe ser un número mayor a 0.' };
    const q = normalizar(material);
    const activos = await this.materiales.listar(false);
    const coinciden = activos.filter((m) => {
      const n = normalizar(m.nombre);
      return n === q || n.includes(q) || q.includes(n);
    });
    if (coinciden.length === 0) return { error: `La tienda no compra "${material}" por ahora.` };
    const exacto = coinciden.find((m) => normalizar(m.nombre) === q);
    if (!exacto && coinciden.length > 1) {
      return { error: 'Hay varios materiales parecidos, indica cuál.', opciones: coinciden.map((m) => m.nombre) };
    }
    const m = exacto ?? coinciden[0];
    const precio = Number(m.precio);
    return { material: m.nombre, unidad: m.unidad, precioUnitario: precio, cantidad, total: r2(cantidad * precio), moneda: 'Bs' };
  }

  async estadoTienda() {
    const t = await this.tienda.obtener();
    return { abierta: t.abierto, duena: t.duena, telefono: t.telefono, proximaApertura: t.proximaApertura };
  }

  async resumenVentas(periodo: Periodo) {
    const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' });
    const restar = (dias: number) => {
      const d = new Date(`${hoy}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() - dias);
      return d.toISOString().slice(0, 10);
    };
    const desde = periodo === 'hoy' ? hoy : periodo === 'semana' ? restar(6) : periodo === 'mes' ? restar(29) : undefined;
    const rep = await this.ventas.reporte({ desde, hasta: desde ? hoy : undefined });
    return {
      periodo,
      desde: desde ?? null,
      hasta: hoy,
      moneda: 'Bs',
      ventas: rep.totales.ventas,
      ingreso: rep.totales.ingreso,
      costo: rep.totales.costo,
      ganancia: rep.totales.ganancia,
      porcentajeGanancia: rep.totales.porcentaje,
      topMateriales: rep.porMaterial.slice(0, 3).map((m) => ({
        material: m.material, cantidad: m.cantidad, unidad: m.unidad, ganancia: m.ganancia,
      })),
    };
  }
}
