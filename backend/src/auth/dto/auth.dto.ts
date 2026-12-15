import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Eidan Perez', description: 'Nombre completo' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(100, { message: 'El nombre es muy largo' })
  nombre: string;

  @ApiProperty({ example: 'eidan@correo.com' })
  @IsEmail({}, { message: 'Correo no válido' })
  email: string;

  @ApiProperty({
    example: 'Reciclar#2026',
    description: 'Mínimo 8 caracteres. Se rechazan las contraseñas débiles.',
  })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72, { message: 'La contraseña es demasiado larga' })
  password: string;
}

export class LoginDto {
  @ApiProperty({ example: 'eidan@correo.com' })
  @IsEmail({}, { message: 'Correo no válido' })
  email: string;

  @ApiProperty({ example: 'Reciclar#2026' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  password: string;

  @ApiPropertyOptional({
    description: 'Identificador devuelto por GET /auth/captcha (obligatorio si el CAPTCHA está activo).',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  captchaId?: string;

  @ApiPropertyOptional({
    example: 'K7M2P',
    description: 'Los caracteres que se ven en la imagen del CAPTCHA.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  captchaRespuesta?: string;
}

export class OlvideDto {
  @ApiProperty({ example: 'eidan@correo.com' })
  @IsEmail({}, { message: 'Correo no válido' })
  email: string;
}

export class RestablecerDto {
  @ApiProperty({ description: 'Código que llega en el enlace de recuperación.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  token: string;

  @ApiProperty({ example: 'NuevaClave#2026' })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72, { message: 'La contraseña es demasiado larga' })
  password: string;
}
