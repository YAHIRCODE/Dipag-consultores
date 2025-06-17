import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { TasksModule } from './tasks/tasks.module';
import { ProjectsModule } from './projects/projects.module';
import { TasksController } from './tasks/tasks.controller';
import { UsuariosModule } from './usuarios/usuarios.module';
import { ReportesModule } from './reportes/reportes.module';
import { EmpresasModule } from './empresas/empresas.module';
import { FoliosModule } from './folios/folios.module';

@Module({
  imports: [
    AuthModule,
    TasksModule,
    ProjectsModule,
    UsuariosModule,
    FoliosModule,
    EmpresasModule,
    ReportesModule,
  ],
  controllers: [TasksController],
})
export class AppModule {}
