import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class ActualizarTiendaDto {
  @ApiProperty({ example: 'Doña Narda' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la dueña es obligatorio' })
  @MaxLength(80)
  duena: string;

  @ApiProperty({ example: '76518221', description: 'Solo números, de 7 a 12 dígitos' })
  @Matches(/^[0-9]{7,12}$/, {
    message: 'El teléfono debe tener solo números (de 7 a 12 dígitos)',
  })
  telefono: string;

  @ApiProperty({ example: true, description: 'Si la tienda está atendiendo ahora' })
  @IsBoolean()
  abierto: boolean;

  @ApiPropertyOptional({ example: 'Mañana desde las 10:00', description: 'Cuándo abrirá, si está cerrada' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  proximaApertura?: string;
}
