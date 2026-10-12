// usuarios.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from './usuario.entity'; // Asegúrate de tener esta entidad
import { UsuariosService } from './usuarios.service';
import { UsuarioController } from './usuario.controller';
import { PermisosController } from './permisos.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario])], // ✅ Necesario para usar repositorio
  providers: [UsuariosService],
  controllers: [UsuarioController, PermisosController],
  exports: [UsuariosService],
})
export class UsuariosModule {}
