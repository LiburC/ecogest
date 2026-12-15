import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CrearMaterialDto {
  @ApiProperty({ example: 'Botella PET' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  nombre: string;

  @ApiProperty({ example: 1.5, description: 'Precio en Bs por kg o por unidad' })
  @IsNumber({}, { message: 'El precio debe ser un número' })
  @Min(0, { message: 'El precio no puede ser negativo' })
  precio: number;

  @ApiProperty({ example: 'kg', enum: ['kg', 'unidad'] })
  @IsIn(['kg', 'unidad'], { message: 'La unidad debe ser kg o unidad' })
  unidad: string;

  @ApiPropertyOptional({ example: 'Limpia y aplastada' })
  @IsOptional()
  @IsString()
  condiciones?: string;

  @ApiPropertyOptional({ description: 'Imagen en base64 (data URL), máximo unos 3 MB' })
  @IsOptional()
  @IsString()
  @MaxLength(3000000, { message: 'La imagen es demasiado grande' })
  imagen?: string;
}

export class ActualizarMaterialDto {
  @ApiPropertyOptional({ example: 'Botella PET' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El nombre no puede estar vacío' })
  nombre?: string;

  @ApiPropertyOptional({ example: 1.8 })
  @IsOptional()
  @IsNumber({}, { message: 'El precio debe ser un número' })
  @Min(0, { message: 'El precio no puede ser negativo' })
  precio?: number;

  @ApiPropertyOptional({ example: 'kg', enum: ['kg', 'unidad'] })
  @IsOptional()
  @IsIn(['kg', 'unidad'], { message: 'La unidad debe ser kg o unidad' })
  unidad?: string;

  @ApiPropertyOptional({ example: 'Limpia, seca y aplastada' })
  @IsOptional()
  @IsString()
  condiciones?: string;

  @ApiPropertyOptional({ description: 'Imagen en base64 (data URL)' })
  @IsOptional()
  @IsString()
  @MaxLength(3000000, { message: 'La imagen es demasiado grande' })
  imagen?: string;
}

export class SimularDto {
  @ApiProperty({ example: 1, description: 'Id del material' })
  @IsNumber()
  materialId: number;

  @ApiProperty({ example: 10, description: 'Peso en kg (o cantidad de unidades)' })
  @IsNumber({}, { message: 'El peso debe ser un número' })
  @Min(0.01, { message: 'El peso debe ser mayor a 0' })
  peso: number;
}
