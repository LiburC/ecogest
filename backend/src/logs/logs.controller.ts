import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Rol } from '../auth/usuario.entity.js';
import { LogsService } from './logs.service.js';

@ApiTags('Logs de acceso')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(Rol.ADMIN)
@Controller('logs')
export class LogsController {
  constructor(private readonly logs: LogsService) {}

  @Get()
  @ApiOperation({
    summary: 'Log de acceso',
    description: 'Usuario, IP, evento (ingreso, salida, ingreso_fallido, ingreso_bloqueado, captcha_fallido), navegador, fecha y hora. Solo administradores.',
  })
  @ApiQuery({ name: 'limite', required: false, description: 'Cantidad de registros (1 a 500, por defecto 100)' })
  listar(@Query('limite') limite?: string) {
    const n = Number.parseInt(limite ?? '', 10);
    return this.logs.listar(Number.isFinite(n) ? Math.min(Math.max(n, 1), 500) : 100);
  }
}