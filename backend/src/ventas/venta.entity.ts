import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { decimal } from './decimal.transformer.js';

/**
 * Una venta que registra la dueña: cuánto le costó el material (precio de compra)
 * y a cuánto lo vendió. Se guarda una "foto" de los precios y del nombre del
 * material, para que los reportes no cambien si después se edita el material.
 */
@Entity('ventas')
export class Venta {
  @PrimaryGeneratedColumn()
  id: number;

  // Día de la venta (YYYY-MM-DD), sin hora, para evitar problemas de zona horaria.
  @Column({ type: 'date' })
  fecha: string;

  @Column({ type: 'int' })
  materialId: number;

  @Column({ type: 'varchar', length: 120 })
  material: string;

  @Column({ type: 'varchar', length: 10 })
  unidad: string;

  @Column('decimal', { precision: 12, scale: 2, transformer: decimal })
  cantidad: number;

  @Column('decimal', { precision: 10, scale: 2, transformer: decimal })
  precioCompra: number;

  @Column('decimal', { precision: 10, scale: 2, transformer: decimal })
  precioVenta: number;

  @Column('decimal', { precision: 12, scale: 2, transformer: decimal })
  costoTotal: number;

  @Column('decimal', { precision: 12, scale: 2, transformer: decimal })
  ventaTotal: number;

  @Column('decimal', { precision: 12, scale: 2, transformer: decimal })
  ganancia: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  cliente: string | null;

  @Column({ type: 'text', nullable: true })
  nota: string | null;

  // Eliminación lógica: una venta anulada no cuenta en los reportes.
  @Column({ default: false })
  anulada: boolean;

  @Column({ type: 'int', nullable: true })
  usuarioId: number | null;

  @CreateDateColumn()
  creadoEn: Date;
}
