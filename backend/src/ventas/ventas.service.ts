import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Material } from '../materiales/material.entity.js';
import { Venta } from './venta.entity.js';
import { ConsultaVentasDto, CrearVentaDto } from './dto/venta.dto.js';

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// Porcentaje de ganancia sobre lo que se invirtió (compra 1.50 y vende 2.30 = 53.33 %).
const porcentaje = (ganancia: number, costo: number) =>
  costo > 0 ? r2((ganancia / costo) * 100) : 0;

function esFechaReal(f: string) {
  const d = new Date(`${f}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f;
}

@Injectable()
export class VentasService {
  constructor(
    @InjectRepository(Venta) private readonly repo: Repository<Venta>,
    @InjectRepository(Material) private readonly materiales: Repository<Material>,
  ) {}

  private hoy() {
    // La tienda está en Bolivia (UTC-4): así "hoy" no cambia a medianoche UTC.
    return new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' });
  }

  async crear(dto: CrearVentaDto, usuarioId: number) {
    const m = await this.materiales.findOne({ where: { id: dto.materialId } });
    if (!m) throw new NotFoundException('Material no encontrado');

    const fecha = dto.fecha ?? this.hoy();
    if (!esFechaReal(fecha)) throw new BadRequestException('La fecha no es válida');

    const cantidad = r2(dto.cantidad);
    const precioCompra = dto.precioCompra ?? m.precio;
    const costoTotal = r2(cantidad * precioCompra);
    const ventaTotal = r2(cantidad * dto.precioVenta);

    const venta = this.repo.create({
      fecha,
      materialId: m.id,
      material: m.nombre,
      unidad: m.unidad,
      cantidad,
      precioCompra,
      precioVenta: dto.precioVenta,
      costoTotal,
      ventaTotal,
      ganancia: r2(ventaTotal - costoTotal),
      cliente: dto.cliente?.trim() || null,
      nota: dto.nota?.trim() || null,
      anulada: false,
      usuarioId,
    });
    return this.repo.save(venta);
  }

  listar(q: ConsultaVentasDto, incluirAnuladas = false) {
    if (q.desde && q.hasta && q.desde > q.hasta) {
      throw new BadRequestException('La fecha "desde" no puede ser posterior a "hasta"');
    }
    const qb = this.repo
      .createQueryBuilder('v')
      .orderBy('v.fecha', 'DESC')
      .addOrderBy('v.id', 'DESC');
    if (q.desde) qb.andWhere('v.fecha >= :desde', { desde: q.desde });
    if (q.hasta) qb.andWhere('v.fecha <= :hasta', { hasta: q.hasta });
    if (q.materialId) qb.andWhere('v.materialId = :mid', { mid: q.materialId });
    if (!incluirAnuladas) qb.andWhere('v.anulada = false');
    if (q.limite) qb.take(q.limite);
    return qb.getMany();
  }

  listarConAnuladas(q: ConsultaVentasDto) {
    return this.listar(q, q.incluirAnuladas === 'true');
  }

  private async cambiarEstado(id: number, anulada: boolean) {
    const v = await this.repo.findOne({ where: { id } });
    if (!v) throw new NotFoundException('Venta no encontrada');
    v.anulada = anulada;
    await this.repo.save(v);
    return { mensaje: anulada ? 'Venta anulada' : 'Venta restaurada' };
  }

  anular(id: number) {
    return this.cambiarEstado(id, true);
  }

  restaurar(id: number) {
    return this.cambiarEstado(id, false);
  }

  /** Reporte con totales, resumen por material y por día, y el detalle de ventas. */
  async reporte(q: ConsultaVentasDto) {
    const ventas = await this.listar({ ...q, limite: undefined }, false);

    type Acum = { ventas: number; cantidad: number; costo: number; ingreso: number; ganancia: number };
    const vacio = (): Acum => ({ ventas: 0, cantidad: 0, costo: 0, ingreso: 0, ganancia: 0 });
    const sumar = (a: Acum, v: Venta) => {
      a.ventas += 1;
      a.cantidad += v.cantidad;
      a.costo += v.costoTotal;
      a.ingreso += v.ventaTotal;
      a.ganancia += v.ganancia;
    };
    const cerrar = (a: Acum) => ({
      ventas: a.ventas,
      cantidad: r2(a.cantidad),
      costo: r2(a.costo),
      ingreso: r2(a.ingreso),
      ganancia: r2(a.ganancia),
      porcentaje: porcentaje(a.ganancia, a.costo),
    });

    const total = vacio();
    const porMaterial = new Map<number, Acum & { material: string; unidad: string }>();
    const porDia = new Map<string, Acum>();

    for (const v of ventas) {
      sumar(total, v);
      if (!porMaterial.has(v.materialId)) {
        porMaterial.set(v.materialId, { ...vacio(), material: v.material, unidad: v.unidad });
      }
      sumar(porMaterial.get(v.materialId)!, v);
      if (!porDia.has(v.fecha)) porDia.set(v.fecha, vacio());
      sumar(porDia.get(v.fecha)!, v);
    }

    return {
      desde: q.desde ?? null,
      hasta: q.hasta ?? null,
      totales: cerrar(total),
      porMaterial: [...porMaterial.entries()]
        .map(([materialId, a]) => ({
          materialId,
          material: a.material,
          unidad: a.unidad,
          ...cerrar(a),
        }))
        .sort((a, b) => b.ganancia - a.ganancia),
      porDia: [...porDia.entries()]
        .map(([fecha, a]) => ({ fecha, ...cerrar(a) }))
        .sort((a, b) => a.fecha.localeCompare(b.fecha)),
      ventas,
    };
  }
}
