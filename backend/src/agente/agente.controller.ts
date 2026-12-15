import { Body, Controller, Get, Post, Request, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Rol } from '../auth/usuario.entity.js';
import { AgenteService } from './agente.service.js';
import { ChatAgenteDto } from './dto/agente.dto.js';

@ApiTags('Agente')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('agente')
export class AgenteController {
  constructor(private readonly service: AgenteService) {}

  @Get('estado')
  @ApiOperation({
    summary: 'Modo del agente',
    description: '"ia" si hay clave ANTHROPIC_API_KEY (usa un modelo de lenguaje con herramientas); "reglas" si no (responde sin servicios externos).',
  })
  estado() {
    return { modo: this.service.modo() };
  }

  @Post('chat')
  @ApiOperation({
    summary: 'Preguntarle al agente inteligente',
    description:
      'El agente consulta precios, calcula cuánto se cobra y dice si la tienda está abierta. ' +
      'El administrador además puede pedir resúmenes de ventas. Solo lee datos: nunca modifica nada. Límite: 20 mensajes por minuto.',
  })
  chat(@Body() dto: ChatAgenteDto, @Request() req: { user: { id: number; rol: Rol } }) {
    return this.service.conversar(req.user.id, req.user.rol, dto.mensaje, dto.historial);
  }
}
