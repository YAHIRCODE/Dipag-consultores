import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Folio } from '../folios/folio.entity';
import { Usuario } from '../usuarios/usuario.entity';

@Entity('reportes')
export class Reporte {
  @PrimaryGeneratedColumn()
  id_reporte: number;

  @ManyToOne(() => Folio)
  @JoinColumn({ name: 'id_folio' })
  folio: Folio;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario;

  @Column()
  calificacion: string;

  @Column({ type: 'text' })
  observaciones: string;

  @Column({ default: false })
  exportado: boolean;

  @Column({ nullable: true })
  formato_exportado: string;

  @CreateDateColumn({ type: 'timestamp' })
  fecha_reporte: Date;
}
