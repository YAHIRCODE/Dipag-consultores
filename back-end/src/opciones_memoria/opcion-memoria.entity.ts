import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  CreateDateColumn,
} from 'typeorm';
import { Folio } from '../folios/folio.entity';

@Entity('opciones_memoria')
export class OpcionMemoria {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  descripcion: string;

  @Column({ default: true })
  activo: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  creado_en: Date;

  @ManyToMany(() => Folio, (folio) => folio.opcionesMemoria)
  folios: Folio[];
}
