import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

/**
 * Endpoints de salud, usados por Docker y Kubernetes para saber si la
 * aplicación está viva (liveness) y lista para atender (readiness).
 */
@ApiTags('Salud')
@Controller('salud')
export class SaludController {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  @Get()
  @ApiOperation({ summary: 'La aplicación está viva (no consulta la base de datos)' })
  vivo() {
    return { estado: 'ok' };
  }

  @Get('listo')
  @ApiOperation({ summary: 'La aplicación puede atender: comprueba la conexión a PostgreSQL' })
  async listo() {
    try {
      await this.db.query('SELECT 1');
      return { estado: 'ok', baseDeDatos: 'conectada' };
    } catch {
      throw new ServiceUnavailableException('La base de datos no responde');
    }
  }
}
