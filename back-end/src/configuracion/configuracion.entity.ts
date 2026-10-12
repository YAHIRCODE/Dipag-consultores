import { Entity, PrimaryColumn, Column, UpdateDateColumn } from 'typeorm';

// Una fila por ajuste: clave (p. ej. 'limite_folios') y su valor como texto
@Entity('configuracion')
export class Configuracion {
  @PrimaryColumn({ length: 50 })
  clave: string;

  @Column()
  valor: string;

  @UpdateDateColumn({ type: 'timestamp' })
  actualizado_en: Date;
}
