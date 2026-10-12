# Dipag Consultores — Back-end

API REST en NestJS + TypeORM (MySQL) para el seguimiento de folios de técnicos.

## Módulos

| Módulo | Descripción |
| --- | --- |
| `auth` | Login con contraseña: admin y supervisor (usuario + contraseña), técnico (nombre + expediente + contraseña). Bloqueo tras 5 intentos fallidos |
| `usuarios`, `empresas` | Catálogos (solo admin) |
| `folios` | Alta y seguimiento de folios; incluye creación desde texto libre |
| `texto-processor` | Extrae datos de un texto con expresiones regulares |
| `dashboard` | Métricas para supervisor/técnico |
| `reportes`, `reportes-avanzados` | Reportes y exportación a Excel, PDF y CSV |

Los roles son `admin`, `supervisor` y `tecnico`; se aplican con `AuthGuard('jwt')` + `RolesGuard` + `@Roles(...)`.

## Puesta en marcha

```bash
npm install
cp .env.example .env   # y completa los valores
npm run start:dev
```

El esquema de la base de datos **no se sincroniza** (`synchronize: false`); debe existir previamente.

## Scripts

- `npm run start:dev` — desarrollo con recarga
- `npm run build` / `npm run start:prod` — producción
- `npm run lint` — ESLint
- `npm test` / `npm run test:e2e` — pruebas
