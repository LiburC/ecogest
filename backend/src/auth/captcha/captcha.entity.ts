import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/**
 * Desafío CAPTCHA pendiente. Nunca se guarda la respuesta en claro:
 * solo una huella (hash), y la fila se borra al usarse (un solo intento).
 */
@Entity('captchas')
export class Captcha {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 64 })
  huella: string;

  @Index()
  @Column({ type: 'timestamp' })
  expira: Date;
}
