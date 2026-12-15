import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { Captcha } from './captcha.entity.js';
import { dibujarCaptcha, textoAleatorio } from './captcha.imagen.js';

const VIDA_MS = 3 * 60 * 1000; // el desafío vale 3 minutos

export type DesafioCaptcha =
  | { activo: false }
  | { activo: true; captchaId: string; imagen: string };

const normalizar = (r: string) => r.replace(/\s+/g, '').toUpperCase();
const huella = (id: string, respuesta: string) =>
  createHash('sha256').update(`${id}:${normalizar(respuesta)}`).digest('hex');

@Injectable()
export class CaptchaService {
  private readonly log = new Logger('Captcha');

  constructor(
    @InjectRepository(Captcha) private readonly repo: Repository<Captcha>,
    private readonly config: ConfigService,
  ) {}

  /** CAPTCHA_ACTIVO=false solo debe usarse en desarrollo (por ejemplo, para probar en Swagger). */
  get activo(): boolean {
    return this.config.get<string>('CAPTCHA_ACTIVO')?.trim().toLowerCase() !== 'false';
  }

  async generar(): Promise<DesafioCaptcha> {
    if (!this.activo) return { activo: false };

    // Limpieza de desafíos vencidos.
    await this.repo.delete({ expira: LessThan(new Date()) }).catch((e: unknown) => {
      this.log.warn(`No se pudo limpiar captchas vencidos: ${String(e)}`);
    });

    const texto = textoAleatorio(5);
    const id = randomUUID();
    await this.repo.save(
      this.repo.create({ id, huella: huella(id, texto), expira: new Date(Date.now() + VIDA_MS) }),
    );

    const svg = dibujarCaptcha(texto);
    return {
      activo: true,
      captchaId: id,
      imagen: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
    };
  }

  /**
   * Comprueba la respuesta. El desafío se consume siempre (acierte o falle):
   * para volver a intentar hay que pedir una imagen nueva.
   */
  async validar(id?: string, respuesta?: string): Promise<boolean> {
    if (!this.activo) return true;
    if (!id || !respuesta) return false;

    const fila = await this.repo.findOne({ where: { id } });
    if (!fila) return false;

    // Si dos peticiones usan el mismo desafío a la vez, solo una lo consigue.
    const borrado = await this.repo.delete({ id });
    if (!borrado.affected) return false;
    if (fila.expira.getTime() < Date.now()) return false;

    const esperado = Buffer.from(fila.huella, 'hex');
    const recibido = Buffer.from(huella(id, respuesta), 'hex');
    return esperado.length === recibido.length && timingSafeEqual(esperado, recibido);
  }
}
