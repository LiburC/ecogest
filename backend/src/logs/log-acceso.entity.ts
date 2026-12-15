import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('logs_acceso')
export class LogAcceso {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int', nullable: true })
  usuarioId: number | null;

  @Column({ type: 'varchar', length: 150 })
  email: string;

  @Column({ type: 'varchar', length: 60 })
  ip: string;

  @Column({ type: 'varchar', length: 30 })
  evento: string; // ingreso | salida | ingreso_fallido | ingreso_bloqueado | captcha_fallido

  @Column({ type: 'varchar', length: 300 })
  navegador: string;

  @CreateDateColumn()
  fecha: Date;
}