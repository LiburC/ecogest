import { Body, Controller, Get, Post, Request, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { CaptchaService } from './captcha/captcha.service.js';
import { LoginDto, OlvideDto, RegisterDto, RestablecerDto } from './dto/auth.dto.js';

type Peticion = {
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
};

function contexto(req: Peticion) {
  const bruta = req.ip ?? 'desconocida';
  const ip = bruta === '::1' ? '127.0.0.1' : bruta.replace('::ffff:', '');
  const ua = req.headers['user-agent'];
  const navegador = (Array.isArray(ua) ? ua[0] : ua) ?? 'desconocido';
  return { ip, navegador: navegador.slice(0, 290) };
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly captcha: CaptchaService,
  ) {}

  @Get('captcha')
  @ApiOperation({
    summary: 'Pedir un CAPTCHA nuevo',
    description:
      'Devuelve una imagen (data URL en base64) y su captchaId. Cada CAPTCHA sirve para UN solo intento ' +
      'de login y vence en 3 minutos. Para verlo en el navegador, pega el valor de "imagen" en la barra de direcciones.',
  })
  obtenerCaptcha() {
    return this.captcha.generar();
  }

  @Post('register')
  @ApiOperation({
    summary: 'Registrar un usuario',
    description: 'Valida la fortaleza de la contraseña (débil, intermedia o fuerte) y la guarda encriptada. Las débiles se rechazan.',
  })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @ApiOperation({
    summary: 'Iniciar sesión',
    description:
      'Exige el CAPTCHA. Tras 3 contraseñas incorrectas seguidas la cuenta se bloquea 5 minutos. ' +
      'Cada ingreso, intento fallido y bloqueo queda en el log de acceso.',
  })
  login(@Body() dto: LoginDto, @Request() req: Peticion) {
    return this.auth.login(dto, contexto(req));
  }

  @Post('olvide')
  @ApiOperation({
    summary: 'Recuperar contraseña: pedir el enlace',
    description:
      'Envía al correo de la persona un enlace de un solo uso que vence en 15 minutos. El enlace NUNCA viaja en la respuesta. ' +
      'Responde lo mismo exista o no el correo, y limita las solicitudes (1 por minuto por cuenta, 10 por hora por IP).',
  })
  olvide(@Body() dto: OlvideDto, @Request() req: Peticion) {
    return this.auth.olvide(dto, contexto(req));
  }

  @Post('restablecer')
  @ApiOperation({ summary: 'Recuperar contraseña: guardar la nueva' })
  restablecer(@Body() dto: RestablecerDto) {
    return this.auth.restablecer(dto);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Post('logout')
  @ApiOperation({ summary: 'Cerrar sesión', description: 'Registra el evento de salida en el log de acceso.' })
  logout(@Request() req: Peticion & { user: { id: number; email: string } }) {
    return this.auth.logout(req.user, contexto(req));
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Get('me')
  @ApiOperation({ summary: 'Datos del usuario con sesión iniciada' })
  me(@Request() req: { user: unknown }) {
    return req.user;
  }
}
