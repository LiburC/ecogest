import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateNested,
} from 'class-validator';

export class TurnoDto {
  @ApiProperty({ enum: ['usuario', 'agente'] })
  @IsIn(['usuario', 'agente'])
  rol: 'usuario' | 'agente';

  @ApiProperty({ example: '¿Cuánto pagan por el cartón?' })
  @IsString()
  @MaxLength(1500)
  texto: string;
}

export class ChatAgenteDto {
  @ApiProperty({ example: '¿Cuánto me pagan por 12 kg de aluminio?', description: 'Pregunta para el agente (máx. 500 caracteres).' })
  @IsString({ message: 'Escribe tu pregunta' })
  @MinLength(1, { message: 'Escribe tu pregunta' })
  @MaxLength(500, { message: 'La pregunta es muy larga (máximo 500 caracteres)' })
  mensaje: string;

  @ApiPropertyOptional({ type: [TurnoDto], description: 'Últimos mensajes de la conversación (máx. 10), para dar contexto.' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => TurnoDto)
  historial?: TurnoDto[];
}
