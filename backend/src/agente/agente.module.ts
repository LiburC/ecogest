import { Module } from '@nestjs/common';
import { MaterialesModule } from '../materiales/materiales.module.js';
import { TiendaModule } from '../tienda/tienda.module.js';
import { VentasModule } from '../ventas/ventas.module.js';
import { AgenteController } from './agente.controller.js';
import { AgenteHerramientas } from './agente.herramientas.js';
import { AgenteService } from './agente.service.js';

@Module({
  imports: [MaterialesModule, TiendaModule, VentasModule],
  controllers: [AgenteController],
  providers: [AgenteService, AgenteHerramientas],
})
export class AgenteModule {}
