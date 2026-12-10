// auth/auth.controller.ts
import {
  Controller,
  Post,
  Get,
  Body,
  Ip,
  NotFoundException,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegistrarEquipoDto } from './dto/registrar-equipo.dto';
import { LoginTecnicoDto } from './dto/login-tecnico.dto';
import { LoginDemoDto } from './dto/login-demo.dto';
import { demoPublico } from '../common/demo';

// Solo es fiable si la API sabe la IP real de cada equipo (ver README de la demo)
const ipHabilitada = () => process.env.ACCESO_POR_IP === '1';
const normalizarIp = (ip: string) =>
  ip === '::1' ? '127.0.0.1' : ip.replace(/^::ffff:/, '');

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

  // Demo pública: entra con la cuenta de prueba del rol elegido, sin contraseña
  @Post('/login-demo')
  async loginDemo(@Body() body: LoginDemoDto) {
    if (!demoPublico()) throw new NotFoundException();
    return this.authService.loginDemo(body.rol);
  }

  // El login la consulta al abrir: dice si hay acceso por IP y si hay demo pública
  @Post('/acceso-ip')
  async accesoPorIp(@Ip() ip: string) {
    const demo = demoPublico();
    if (!ipHabilitada()) return { disponible: false, demo };
    return {
      disponible: true,
      demo,
      ...(await this.authService.accesoPorIp(normalizarIp(ip))),
    };
  }

  @Post('/acceso-ip/registrar')
  async registrarEquipo(@Body() body: RegistrarEquipoDto, @Ip() ip: string) {
    if (!ipHabilitada()) throw new NotFoundException();
    return this.authService.registrarEquipo(
      body.nombre,
      body.expediente,
      normalizarIp(ip),
    );
  }
}
