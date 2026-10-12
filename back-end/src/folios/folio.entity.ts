import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  JoinColumn,
  ManyToOne,
  CreateDateColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Usuario } from '../usuarios/usuario.entity';
import { Empresa } from '../empresas/empresa.entity';
import { OpcionMemoria } from '../opciones_memoria/opcion-memoria.entity';

@Entity('folios')
export class Folio {
  @PrimaryGeneratedColumn()
  id_folio: number;

  @ManyToOne(() => Usuario)
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario;

  @ManyToOne(() => Empresa)
  @JoinColumn({ name: 'id_empresa' })
  empresa: Empresa;

  @CreateDateColumn({ type: 'timestamp' })
  fecha_creacion: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  fecha_actualizacion: Date;

  @Column({ type: 'text', nullable: true })
  campo_memoria: string;

  @Column({ nullable: true })
  folio_codigo: string;

  @Column({ default: false })
  uso_app: boolean;

  @Column()
  tipo_problema: string;

  @Column({
    type: 'enum',
    enum: ['proceso', 'finalizado', 'no terminado'],
    default: 'proceso',
  })
  status: string;

  @Column()
  telefono_cliente: string;

  @Column()
  centro_trabajo: string;

  @Column({ type: 'text' })
  ubicacion_domicilio: string;

  @Column({ type: 'text' })
  ubicacion_terminal: string;

  @Column({ type: 'text' })
  ubicacion_tecnico: string;

  @ManyToMany(() => OpcionMemoria, (opcion) => opcion.folios, { cascade: true })
  @JoinTable({
    name: 'folio_opciones_memoria',
    joinColumn: { name: 'folio_id', referencedColumnName: 'id_folio' },
    inverseJoinColumn: { name: 'opcion_id', referencedColumnName: 'id' },
  })
  opcionesMemoria: OpcionMemoria[];
}
