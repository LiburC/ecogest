import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Rol } from '../auth/usuario.entity.js';
import { TiendaService } from './tienda.service.js';
import { ActualizarTiendaDto } from './dto/tienda.dto.js';

@ApiTags('Tienda')
@Controller('tienda')
export class TiendaController {
  constructor(private readonly service: TiendaService) {}

  @Get()
  @ApiOperation({ summary: 'Datos públicos de la tienda: dueña, teléfono y si está abierta' })
  obtener() {
    return this.service.obtener();
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Rol.ADMIN)
  @Put()
  @ApiOperation({ summary: 'Actualizar datos y estado de la tienda (administrador)' })
  actualizar(@Body() dto: ActualizarTiendaDto) {
    return this.service.actualizar(dto);
  }
}