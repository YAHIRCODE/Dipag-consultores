// auth/auth.controller.ts
import {
  Controller,
  Post,
  Get,
  Body,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { LoginTecnicoDto } from './dto/login-tecnico.dto';

@Controller('')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // El front lo usa para saber qué páginas mostrar al usuario ya autenticado
  @Get('/perfil')
  @UseGuards(AuthGuard('jwt'))
  perfil(@Request() req: { user: unknown }) {
    return req.user;
  }

  @Post('/login-admin')
  async loginAdmin(@Body() body: LoginDto) {
    return this.authService.loginAdmin(body.username, body.password);
  }

  @Post('/login-tecnico')
  async loginTecnico(@Body() body: LoginTecnicoDto) {
    return this.authService.loginTecnico(
      body.nombre,
      body.expediente,
      body.password,
    );
  }

  @Post('/login-supervisor')
  async loginSupervisor(@Body() body: LoginDto) {
    return this.authService.loginsupervisor(body.username, body.password);
  }
}
