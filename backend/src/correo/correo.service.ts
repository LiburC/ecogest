import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { enviarPorSmtp } from './smtp.js';

const escapar = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export type ProveedorCorreo = 'smtp' | 'resend' | null;

/**
 * Envía correos de dos formas posibles (se usa la primera que esté configurada):
 *
 *  1. SMTP (Gmail, Outlook, Brevo...): SMTP_HOST, SMTP_PORT, SMTP_USER y SMTP_PASS.
 *     Con Gmail: puerto 465 y una "contraseña de aplicación" (no la clave normal).
 *  2. Resend (https://resend.com): RESEND_API_KEY. Con el remitente de prueba solo
 *     entrega al correo con el que creaste tu cuenta de Resend.
 */
@Injectable()
export class CorreoService {
  private readonly log = new Logger('Correo');

  constructor(private readonly config: ConfigService) {}

  private leer(clave: string): string {
    return this.config.get<string>(clave)?.trim() ?? '';
  }

  get proveedor(): ProveedorCorreo {
    if (this.leer('SMTP_HOST') && this.leer('SMTP_USER') && this.leer('SMTP_PASS')) return 'smtp';
    if (this.leer('RESEND_API_KEY')) return 'resend';
    return null;
  }

  get configurado(): boolean {
    return this.proveedor !== null;
  }

  async enviar(para: string, asunto: string, html: string): Promise<boolean> {
    switch (this.proveedor) {
      case 'smtp':
        return this.porSmtp(para, asunto, html);
      case 'resend':
        return this.porResend(para, asunto, html);
      default:
        return false;
    }
  }

  private async porSmtp(para: string, asunto: string, html: string): Promise<boolean> {
    const usuario = this.leer('SMTP_USER');
    const puerto = Number(this.leer('SMTP_PORT') || 465);
    try {
      await enviarPorSmtp({
        host: this.leer('SMTP_HOST'),
        port: puerto,
        usuario,
        clave: this.leer('SMTP_PASS'),
        desde: this.leer('CORREO_REMITENTE') || `EcoGest <${usuario}>`,
        para,
        asunto,
        html,
        // Solo en servidores con certificado propio: SMTP_VERIFICAR_CERTIFICADO=false
        verificarCertificado: this.leer('SMTP_VERIFICAR_CERTIFICADO').toLowerCase() !== 'false',
      });
      return true;
    } catch (e) {
      const texto = e instanceof Error ? e.message : String(e);
      const ayuda = /SMTP 535/.test(texto)
        ? ' (usuario o contraseña incorrectos; en Gmail hay que usar una "contraseña de aplicación")'
        : '';
      this.log.error(`No se pudo enviar el correo por SMTP: ${texto}${ayuda}`);
      return false;
    }
  }

  private async porResend(para: string, asunto: string, html: string): Promise<boolean> {
    const desde = this.leer('CORREO_REMITENTE') || 'EcoGest <onboarding@resend.dev>';
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.leer('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: desde, to: [para], subject: asunto, html }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!r.ok) {
        this.log.error(`Resend respondió ${r.status}: ${(await r.text()).slice(0, 300)}`);
        return false;
      }
      return true;
    } catch (e) {
      this.log.error(`No se pudo contactar a Resend: ${String(e)}`);
      return false;
    }
  }

  plantillaRecuperacion(nombre: string, enlace: string): string {
    return `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#064e3b">
        <h2 style="color:#047857">EcoGest</h2>
        <p>Hola ${escapar(nombre)},</p>
        <p>Recibimos una solicitud para cambiar la contraseña de tu cuenta. Pulsa el botón para crear una nueva.
        El enlace funciona <b>una sola vez</b> y vence en <b>15 minutos</b>.</p>
        <p style="margin:24px 0">
          <a href="${escapar(enlace)}"
             style="background:#059669;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">
            Crear nueva contraseña
          </a>
        </p>
        <p style="font-size:13px;color:#475569">Si el botón no funciona, copia esta dirección en tu navegador:<br>${escapar(enlace)}</p>
        <p style="font-size:13px;color:#475569">Si no fuiste tú, ignora este mensaje: tu contraseña no cambiará.</p>
      </div>`;
  }
}
