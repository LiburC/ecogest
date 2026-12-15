import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Material } from './material.entity.js';
import { ActualizarMaterialDto, CrearMaterialDto } from './dto/material.dto.js';

@Injectable()
export class MaterialesService {
  constructor(
    @InjectRepository(Material) private readonly repo: Repository<Material>,
  ) {}

  listar(incluirInactivos = false) {
    return this.repo.find({
      where: incluirInactivos ? {} : { activo: true },
      order: { nombre: 'ASC' },
    });
  }

  async obtener(id: number) {
    const m = await this.repo.findOne({ where: { id } });
    if (!m) throw new NotFoundException('Material no encontrado');
    return m;
  }

  crear(dto: CrearMaterialDto) {
    return this.repo.save(this.repo.create(dto));
  }

  async actualizar(id: number, dto: ActualizarMaterialDto) {
    const m = await this.obtener(id);
    Object.assign(m, dto);
    return this.repo.save(m);
  }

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

  async simular(materialId: number, peso: number) {
    const m = await this.obtener(materialId);
    if (!m.activo) throw new BadRequestException('Material no disponible');
    return {
      material: m.nombre,
      unidad: m.unidad,
      precioUnitario: m.precio,
      peso,
      total: Number((peso * m.precio).toFixed(2)),
    };
  }
}