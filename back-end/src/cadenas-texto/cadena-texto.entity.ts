// cadenas-texto/cadena-texto.entity.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Folio } from '../folios/folio.entity';

@Entity('cadenas_texto')
export class CadenaTexto {
  @PrimaryGeneratedColumn()
  id_cadena: number;

  @Column({ type: 'text' })
  texto_original: string;

  @Column({ default: false })
  procesado: boolean;

  @ManyToOne(() => Folio, { nullable: true })
  @JoinColumn({ name: 'id_folio' })
  folio: Folio;

  @CreateDateColumn({ type: 'timestamp' })
  creado_en: Date;
}
