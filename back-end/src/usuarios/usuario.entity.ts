import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Empresa } from '../empresas/empresa.entity';

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn()
  id_usuario: number;

  @Column()
  nombre: string;

  @Column({ nullable: true })
  username: string;

  @Column({ nullable: true, select: false })
  password: string;

  @Column({ nullable: true })
  expediente: string;

  @Column({ nullable: true })
  ip: string;

  @Column({ nullable: true })
  telefono: string;

  @Column({
    type: 'enum',
    enum: ['admin', 'tecnico', 'supervisor'],
  })
  rol: 'admin' | 'tecnico' | 'supervisor';

  @ManyToOne(() => Empresa, { nullable: true })
  @JoinColumn({ name: 'id_empresa' })
  empresa: Empresa;

  @Column({ nullable: true })
  email: string;

  // Permisos asignados por el admin. null = los que correspondan a su rol
  @Column({ type: 'json', nullable: true })
  permisos: string[] | null;

  @Column({ default: true })
  activo: boolean;

  @Column({ type: 'timestamp', nullable: true })
  ultimo_acceso: Date;

  @Column({ default: 0 })
  intentos_fallidos: number;

  @Column({ default: false })
  bloqueado: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  creado_en: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  actualizado_en: Date;
}
