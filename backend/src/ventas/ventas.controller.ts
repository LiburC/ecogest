import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Request, UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Rol } from '../auth/usuario.entity.js';
import { VentasService } from './ventas.service.js';
import { ConsultaVentasDto, CrearVentaDto } from './dto/venta.dto.js';

@ApiTags('Ventas')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(Rol.ADMIN)
@Controller('ventas')
export class VentasController {
  constructor(private readonly service: VentasService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar una venta', description: 'Calcula costo, ingreso y ganancia a partir de los precios de compra y venta.' })
  crear(@Body() dto: CrearVentaDto, @Request() req: { user: { id: number } }) {
    return this.service.crear(dto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar ventas' })
  listar(@Query() q: ConsultaVentasDto) {
    return this.service.listarConAnuladas(q);
  }

  @Get('reporte')
  @ApiOperation({ summary: 'Reporte de ventas y ganancias', description: 'Totales, resumen por material y por día. Es la fuente de los gráficos y del PDF.' })
  reporte(@Query() q: ConsultaVentasDto) {
    return this.service.reporte(q);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Anular una venta', description: 'Eliminación lógica: no se borra, se marca como anulada.' })
  anular(@Param('id', ParseIntPipe) id: number) {
    return this.service.anular(id);
  }

  @Patch(':id/restaurar')
  @ApiOperation({ summary: 'Restaurar una venta anulada' })
  restaurar(@Param('id', ParseIntPipe) id: number) {
    return this.service.restaurar(id);
  }
}
