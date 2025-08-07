// auth/auth.controller.ts
import { Controller, Post, Body, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Request } from 'express';

@Controller('')
export class AuthController {
  constructor(private readonly authService: AuthService) {}
  @Post('/probando')
  getTasks() {
    return 'Probando la ruta de autenticación';
  }
  @Post('/login-admin')
  async loginAdmin(@Body() body: { username: string; password: string }) {
    // console.log(' BODY RECIBIDO:', body);
    return this.authService.loginAdmin(body.username, body.password);
  }
  @Post('/login-tecnico')
  async loginTecnico(
    @Body() body: { nombre: string; expediente: string },
    @Req() req: Request,
  ) {
    const ip = req.ip || req.connection.remoteAddress || '';
    console.log(' IP detectada:', ip);

    return this.authService.loginTecnico(body.nombre, body.expediente);
  }

  @Post('/login-supervisor')
  async loginSupervisor(@Body() body: { username: string; password: string }) {
    return this.authService.loginsupervisor(body.username, body.password);
  }
}
