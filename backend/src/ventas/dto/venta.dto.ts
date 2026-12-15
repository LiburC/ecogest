import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn, IsInt, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min,
} from 'class-validator';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MSG_FECHA = 'La fecha debe tener el formato AAAA-MM-DD';

export class CrearVentaDto {
  @ApiProperty({ example: 1, description: 'Id del material vendido' })
  @IsInt({ message: 'Elige un material' })
  materialId: number;

  @ApiProperty({ example: 25, description: 'Kilos (o unidades) vendidos' })
  @IsNumber({}, { message: 'La cantidad debe ser un número' })
  @Min(0.01, { message: 'La cantidad debe ser mayor a 0' })
  cantidad: number;

  // Si no se envía, se usa el precio actual del material.
  @ApiPropertyOptional({ example: 1.5, description: 'Precio al que compraste. Si falta, se usa el precio vigente del material.' })
  @IsOptional()
  @IsNumber({}, { message: 'El precio de compra debe ser un número' })
  @Min(0, { message: 'El precio de compra no puede ser negativo' })
  precioCompra?: number;

  @ApiProperty({ example: 2.3, description: 'Precio al que vendes' })
  @IsNumber({}, { message: 'El precio de venta debe ser un número' })
  @Min(0, { message: 'El precio de venta no puede ser negativo' })
  precioVenta: number;

  @ApiPropertyOptional({ example: '2026-11-22', description: 'AAAA-MM-DD. Si falta, se usa hoy.' })
  @IsOptional()
  @Matches(FECHA, { message: MSG_FECHA })
  fecha?: string;

  @ApiPropertyOptional({ example: 'Recicladora Sur' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'El nombre del comprador es muy largo' })
  cliente?: string;

  @ApiPropertyOptional({ example: 'Entrega semanal' })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'La nota es muy larga' })
  nota?: string;
}

export class ConsultaVentasDto {
  @ApiPropertyOptional({ example: '2026-11-01', description: 'Desde (AAAA-MM-DD)' })
  @IsOptional()
  @Matches(FECHA, { message: MSG_FECHA })
  desde?: string;

  @ApiPropertyOptional({ example: '2026-11-30', description: 'Hasta (AAAA-MM-DD)' })
  @IsOptional()
  @Matches(FECHA, { message: MSG_FECHA })
  hasta?: string;

  @ApiPropertyOptional({ example: 1, description: 'Filtrar por material' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  materialId?: number;

  @ApiPropertyOptional({ example: 100, description: 'Máximo de registros (1 a 500)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limite?: number;

  @ApiPropertyOptional({ enum: ['true', 'false'], description: 'Incluir ventas anuladas' })
  @IsOptional()
  @IsIn(['true', 'false'])
  incluirAnuladas?: string;
}
