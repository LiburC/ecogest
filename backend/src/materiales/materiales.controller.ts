import {
  Body, Controller, Delete, Get, Param, ParseIntPipe,
  Patch, Post, Put, Query, Request, UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Rol } from '../auth/usuario.entity.js';
import { MaterialesService } from './materiales.service.js';
import { ActualizarMaterialDto, CrearMaterialDto, SimularDto } from './dto/material.dto.js';

@ApiTags('Materiales')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('materiales')
export class MaterialesController {
  constructor(private readonly service: MaterialesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar materiales activos', description: 'Con ?todos=true un administrador también ve los dados de baja.' })
  @ApiQuery({ name: 'todos', required: false, description: 'true para incluir inactivos (solo administrador)' })
  listar(
    @Query('todos') todos: string | undefined,
    @Request() req: { user: { rol: Rol } },
  ) {
    const verTodos = todos === 'true' && req.user.rol === Rol.ADMIN;
    return this.service.listar(verTodos);
  }

  @Post('simular')
  @ApiOperation({ summary: 'Simular cuánto se cobrará', description: 'Multiplica el peso (o cantidad) por el precio vigente del material.' })
  simular(@Body() dto: SimularDto) {
    return this.service.simular(dto.materialId, dto.peso);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver un material' })
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.service.obtener(id);
  }

  @Roles(Rol.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Crear un material (administrador)' })
  crear(@Body() dto: CrearMaterialDto) {
    return this.service.crear(dto);
  }

  @Roles(Rol.ADMIN)
  @Put(':id')
  @ApiOperation({ summary: 'Editar un material (administrador)' })
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarMaterialDto) {
    return this.service.actualizar(id, dto);
  }

  @Roles(Rol.ADMIN)
  @Delete(':id')
  @ApiOperation({ summary: 'Dar de baja un material', description: 'Eliminación lógica: el registro se conserva y se puede restaurar.' })
  desactivar(@Param('id', ParseIntPipe) id: number) {
    return this.service.desactivar(id);
  }

  @Roles(Rol.ADMIN)
  @Patch(':id/restaurar')
  @ApiOperation({ summary: 'Restaurar un material dado de baja' })
  restaurar(@Param('id', ParseIntPipe) id: number) {
    return this.service.restaurar(id);
  }
}