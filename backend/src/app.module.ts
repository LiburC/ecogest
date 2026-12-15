import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { MaterialesModule } from './materiales/materiales.module.js';
import { TiendaModule } from './tienda/tienda.module.js';
import { VentasModule } from './ventas/ventas.module.js';
import { AgenteModule } from './agente/agente.module.js';
import { SaludController } from './salud/salud.controller.js';
import { validarEntorno } from './config/entorno.js';
import { crearOpcionesTypeOrm } from './config/typeorm.config.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validarEntorno }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: crearOpcionesTypeOrm,
    }),
    AuthModule,
    MaterialesModule,
    TiendaModule,
    VentasModule,
    AgenteModule,
  ],
  controllers: [AppController, SaludController],
  providers: [AppService],
})
export class AppModule {}
