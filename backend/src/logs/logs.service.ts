import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LogAcceso } from './log-acceso.entity.js';

@Injectable()
export class LogsService {
  constructor(
    @InjectRepository(LogAcceso) private readonly repo: Repository<LogAcceso>,
  ) {}

  registrar(data: {
    usuarioId: number | null;
    email: string;
    ip: string;
    evento: string;
    navegador: string;
  }) {
    return this.repo.save(this.repo.create(data));
  }

  listar(limite = 100) {
    return this.repo.find({ order: { fecha: 'DESC' }, take: limite });
  }
}