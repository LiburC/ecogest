import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('tienda')
export class Tienda {
  @PrimaryColumn()
  id: number;

  @Column({ type: 'varchar', length: 80 })
  duena: string;

  @Column({ type: 'varchar', length: 15 })
  telefono: string;

  @Column({ default: false })
  abierto: boolean;

  @Column({ type: 'varchar', length: 120, nullable: true })
  proximaApertura: string | null;
}