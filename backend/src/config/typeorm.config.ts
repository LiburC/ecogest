import type { ConfigService } from '@nestjs/config';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { esVerdadero } from './entorno.js';

/**
 * Opciones de conexión a PostgreSQL.
 *
 *  - En tu computadora: DB_HOST, DB_PORT, DB_USER, DB_PASSWORD y DB_NAME.
 *  - En un hosting (Neon, Supabase, Render...): una sola variable DATABASE_URL.
 *    Estos servicios exigen conexión cifrada: se activa sola si la URL trae
 *    "sslmode=require", o con DB_SSL=true.
 *  - DB_SYNC=false desactiva la creación automática de tablas.
 */
export function crearOpcionesTypeOrm(config: ConfigService): TypeOrmModuleOptions {
  const url = config.get<string>('DATABASE_URL')?.trim();
  const usaSsl =
    esVerdadero(config.get<string>('DB_SSL')) ||
    (!!url && /sslmode=(require|verify-ca|verify-full)/i.test(url));

  const conexion = url
    ? { url }
    : {
        host: config.get<string>('DB_HOST'),
        port: Number(config.get<string>('DB_PORT') ?? 5432),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_NAME'),
      };

  return {
    type: 'postgres',
    ...conexion,
    // Los servicios gratuitos suelen usar certificados propios.
    ssl: usaSsl ? { rejectUnauthorized: false } : false,
    autoLoadEntities: true,
    synchronize: esVerdadero(config.get<string>('DB_SYNC'), true),
    // Al arrancar con Docker o Kubernetes, la base puede tardar unos segundos.
    retryAttempts: 10,
    retryDelay: 3000,
  };
}
