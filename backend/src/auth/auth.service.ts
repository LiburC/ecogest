import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  HttpException,
  HttpStatus,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { Usuario } from './usuario.entity.js';
import { LoginDto, OlvideDto, RegisterDto, RestablecerDto } from './dto/auth.dto.js';
import { evaluarPassword } from './password.util.js';
import { LogsService } from '../logs/logs.service.js';
import { CorreoService } from '../correo/correo.service.js';
import { CaptchaService } from './captcha/captcha.service.js';
import { esVerdadero } from '../config/entorno.js';
import { LimitadorVentana } from './limitador.js';

const MAX_INTENTOS = 3;
const MINUTOS_BLOQUEO = 5;
const VIDA_ENLACE_MS = 15 * 60 * 1000; // el enlace de recuperación vale 15 minutos
const ESPERA_ENTRE_ENLACES_MS = 60 * 1000; // y no se envía otro antes de 1 minuto

type Contexto = { ip: string; navegador: string };

@Injectable()
export class AuthService {
  private readonly log = new Logger('Auth');
  private readonly limiteOlvide = new LimitadorVentana(10, 60 * 60 * 1000); // 10 solicitudes por IP por hora

  constructor(
    @InjectRepository(Usuario) private readonly repo: Repository<Usuario>,
    private readonly jwt: JwtService,
    private readonly logs: LogsService,
    private readonly captcha: CaptchaService,
    private readonly correo: CorreoService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const fortaleza = evaluarPassword(dto.password);
    if (fortaleza === 'debil') {
      throw new BadRequestException(
        'Contraseña débil. Usa mayúsculas, minúsculas, números y símbolos.',
      );
    }

    const existe = await this.repo.findOne({ where: { email: dto.email } });
    if (existe) throw new ConflictException('El correo ya está registrado');

    const hash = await bcrypt.hash(dto.password, 10);
    const usuario = await this.repo.save(
      this.repo.create({ nombre: dto.nombre, email: dto.email, password: hash }),
    );

    return { id: usuario.id, email: usuario.email, fortaleza };
  }

  async login(dto: LoginDto, ctx: Contexto) {
    // El CAPTCHA se comprueba primero: un robot no llega ni a probar contraseñas.
    const captchaOk = await this.captcha.validar(dto.captchaId, dto.captchaRespuesta);
    if (!captchaOk) {
      await this.logs.registrar({
        usuarioId: null, email: dto.email, evento: 'captcha_fallido', ...ctx,
      });
      throw new BadRequestException(
        'Verificación incorrecta. Escribe los caracteres de la imagen nueva.',
      );
    }

    const u = await this.repo.findOne({ where: { email: dto.email } });

    if (!u || !u.activo) {
      await this.logs.registrar({
        usuarioId: null, email: dto.email, evento: 'ingreso_fallido', ...ctx,
      });
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (u.bloqueadoHasta && u.bloqueadoHasta > new Date()) {
      await this.logs.registrar({
        usuarioId: u.id, email: u.email, evento: 'ingreso_bloqueado', ...ctx,
      });
      const min = Math.ceil((u.bloqueadoHasta.getTime() - Date.now()) / 60000);
      throw new ForbiddenException(
        `Cuenta bloqueada. Intenta de nuevo en ${min} minuto(s).`,
      );
    }

    const ok = await bcrypt.compare(dto.password, u.password);
    if (!ok) {
      await this.logs.registrar({
        usuarioId: u.id, email: u.email, evento: 'ingreso_fallido', ...ctx,
      });
      u.intentosFallidos += 1;
      if (u.intentosFallidos >= MAX_INTENTOS) {
        u.bloqueadoHasta = new Date(Date.now() + MINUTOS_BLOQUEO * 60000);
        u.intentosFallidos = 0;
        await this.repo.save(u);
        throw new ForbiddenException(
          `Demasiados intentos. Cuenta bloqueada por ${MINUTOS_BLOQUEO} minutos.`,
        );
      }
      await this.repo.save(u);
      throw new UnauthorizedException(
        `Credenciales inválidas. Intentos restantes: ${MAX_INTENTOS - u.intentosFallidos}`,
      );
    }

    u.intentosFallidos = 0;
    u.bloqueadoHasta = null;
    await this.repo.save(u);

    await this.logs.registrar({
      usuarioId: u.id, email: u.email, evento: 'ingreso', ...ctx,
    });

    const token = await this.jwt.signAsync({ sub: u.id, email: u.email, rol: u.rol });
    return {
      access_token: token,
      usuario: { id: u.id, nombre: u.nombre, email: u.email, rol: u.rol },
    };
  }

  async logout(user: { id: number; email: string }, ctx: Contexto) {
    await this.logs.registrar({
      usuarioId: user.id, email: user.email, evento: 'salida', ...ctx,
    });
    return { mensaje: 'Sesión cerrada' };
  }

  async olvide(dto: OlvideDto, ctx: Contexto) {
    const respuesta: { mensaje: string; enlaceDemo?: string } = {
      mensaje:
        'Si el correo está registrado, te enviamos un enlace para cambiar tu contraseña. Revisa tu bandeja de entrada y la carpeta de spam.',
    };

    // Freno por IP: evita que alguien use esta función para llenar de correos a otra persona.
    if (!this.limiteOlvide.permitir(ctx.ip)) {
      throw new HttpException(
        'Hiciste demasiadas solicitudes. Intenta de nuevo en una hora.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const u = await this.repo.findOne({ where: { email: dto.email } });
    if (!u || !u.activo) return respuesta;

    // Freno por cuenta: no se envía otro enlace si ya se envió uno hace menos de un minuto.
    const emitidoEn = u.resetExpira ? u.resetExpira.getTime() - VIDA_ENLACE_MS : 0;
    if (emitidoEn > Date.now() - ESPERA_ENTRE_ENLACES_MS) return respuesta;

    const token = randomBytes(32).toString('hex');
    u.resetToken = createHash('sha256').update(token).digest('hex');
    u.resetExpira = new Date(Date.now() + VIDA_ENLACE_MS);
    await this.repo.save(u);

    const base = (this.config.get<string>('FRONTEND_URL') || 'http://localhost:5173').replace(/\/+$/, '');
    const enlace = `${base}/restablecer?token=${token}`;

    // Seguridad: el enlace solo llega al correo de la persona. Nunca va en la respuesta
    // de la API, porque entonces cualquiera que conozca un correo podría cambiarle la clave.
    const enviado = await this.correo.enviar(
      u.email,
      'Recupera tu contraseña de EcoGest',
      this.correo.plantillaRecuperacion(u.nombre, enlace),
    );

    const produccion = this.config.get<string>('NODE_ENV') === 'production';
    if (!enviado) {
      if (!this.correo.configurado && !produccion) {
        // Sin servidor de correo, en desarrollo: el enlace sale SOLO en la consola del servidor.
        this.log.warn(`Correo sin configurar. Enlace de recuperación para ${u.email}: ${enlace}`);
      } else if (!this.correo.configurado) {
        this.log.error('No se puede enviar el correo de recuperación: configura SMTP_* o RESEND_API_KEY.');
      }
    }

    // Solo para presentaciones sin correo. Es INSEGURO: por eso está apagado por defecto.
    if (esVerdadero(this.config.get<string>('RECUPERACION_DEMO'), false)) {
      respuesta.enlaceDemo = enlace;
    }
    return respuesta;
  }

  async restablecer(dto: RestablecerDto) {
    const hash = createHash('sha256').update(dto.token).digest('hex');
    const u = await this.repo.findOne({ where: { resetToken: hash } });

    if (!u || !u.resetExpira || u.resetExpira < new Date()) {
      throw new BadRequestException('El enlace no es válido o ya expiró');
    }
    if (evaluarPassword(dto.password) === 'debil') {
      throw new BadRequestException(
        'Contraseña débil. Usa mayúsculas, minúsculas, números y símbolos.',
      );
    }

    u.password = await bcrypt.hash(dto.password, 10);
    u.resetToken = null;
    u.resetExpira = null;
    u.intentosFallidos = 0;
    u.bloqueadoHasta = null;
    await this.repo.save(u);

    return { mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' };
  }
}