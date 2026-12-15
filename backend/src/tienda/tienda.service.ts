import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tienda } from './tienda.entity.js';
import { ActualizarTiendaDto } from './dto/tienda.dto.js';

@Injectable()
export class TiendaService {
  constructor(
    @InjectRepository(Tienda) private readonly repo: Repository<Tienda>,
  ) {}

  async obtener() {
    let t = await this.repo.findOne({ where: { id: 1 } });
    if (!t) {
      t = await this.repo.save(
        this.repo.create({
          id: 1,
          duena: 'Doña Narda',
          telefono: '76518221',
          abierto: false,
          proximaApertura: null,
        }),
      );
    }
    return t;
  }

  async actualizar(dto: ActualizarTiendaDto) {
    const t = await this.obtener();
    Object.assign(t, dto);
    return this.repo.save(t);
  }
}