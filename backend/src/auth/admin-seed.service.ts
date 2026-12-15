import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Rol, Usuario } from './usuario.entity.js';
import { evaluarPassword } from './password.util.js';

/**
 * Crea el administrador inicial al arrancar, si en el .env están
 * ADMIN_EMAIL y ADMIN_PASSWORD. Así una base de datos nueva (Docker,
 * Kubernetes, hosting) ya tiene quién administre, sin escribir SQL.
 *
 *  - Si el correo no existe: lo crea como administrador.
 *  - Si ya existe: solo le asegura el rol de administrador (no toca su contraseña).
 */
@Injectable()
export class AdminSeedService implements OnApplicationBootstrap {
  private readonly log = new Logger('AdminInicial');

  constructor(
    @InjectRepository(Usuario) private readonly repo: Repository<Usuario>,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    const email = this.config.get<string>('ADMIN_EMAIL')?.trim();
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) return;

    try {
      const existente = await this.repo.findOne({ where: { email } });
      if (existente) {
        if (existente.rol !== Rol.ADMIN) {
          existente.rol = Rol.ADMIN;
          await this.repo.save(existente);
          this.log.log(`El usuario ${email} ahora es administrador.`);
        }
        return;
      }

      if (password.length < 8 || evaluarPassword(password) === 'debil') {
        this.log.warn(
          'ADMIN_PASSWORD es débil: no se creó el administrador. ' +
            'Usa 8 o más caracteres con mayúsculas, minúsculas, números y símbolos.',
        );
        return;
      }

      await this.repo.save(
        this.repo.create({
          nombre: this.config.get<string>('ADMIN_NOMBRE')?.trim() || 'Administrador',
          email,
          password: await bcrypt.hash(password, 10),
          rol: Rol.ADMIN,
        }),
      );
      this.log.log(`Administrador inicial creado: ${email}`);
    } catch (e) {
      this.log.error(`No se pudo crear el administrador inicial: ${String(e)}`);
    }
  }
}
