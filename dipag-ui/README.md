# DIPAG · Frontend (React + TypeScript + Tailwind + Lucide)

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build de producción
```

## Conectar la API existente

1. Copia `.env.example` a `.env` y define `VITE_API_URL` (ej. `http://localhost:3000/api`).
   Sin esa variable la app usa datos de ejemplo en memoria.
2. Ajusta rutas y campos en `src/api/folios.ts` (`httpFoliosApi`) si tu API difiere de
   `GET /folios` y `POST /folios`. El tipo `Folio` está en `src/types.ts`.
3. El token se lee de `localStorage.token` y se envía como `Authorization: Bearer …` (`src/api/http.ts`).
4. La sesión (`src/context/SessionContext.tsx`) trae usuarios fijos; reemplázala con tu autenticación.
   El menú de perfil incluye "Ver como" solo para revisar cada rol durante el desarrollo.

## Panel operativo (`src/features/dashboard/DashboardOperativo.tsx`)

Componente de un solo archivo, sin dependencias internas (solo `react` y `lucide-react`). Consume con
`Authorization: Bearer <localStorage.token>`:

- `GET /dashboard/estadisticas`, `/dashboard/folios-centro-trabajo`, `/dashboard/ultimos-folios?limite=8`, `/dashboard/top-tecnicos?limite=4`
- `GET /reportes/exportar-pdf`, `/reportes/exportar/excel`, `/reportes/exportar-csv` (descarga con `Blob` + `URL.createObjectURL`)

La URL base se pasa por prop. Para montarlo en otra app: `import DashboardOperativo from './DashboardOperativo'` y `<DashboardOperativo apiUrl="http://localhost:3000/api" />` (en este proyecto, `import.meta.env.VITE_API_URL`).
Si el backend usa CORS, expón `Content-Disposition` (`exposedHeaders`) para que el archivo conserve el nombre que envía el servidor.
La columna "Detección de app" usa `deteccion_app` si la API lo envía; si no, se simula a partir del estado.

## Estructura

```
src/
  api/          cliente HTTP, contrato FoliosApi y datos de ejemplo
  components/
    layout/     AppLayout, Sidebar (240→64 px), Header (56 px, breadcrumbs, zona, perfil)
    ui/         Badge, Button, Chip, Dropdown, KpiCard, Pagination, Skeleton, Toast
  config/nav.ts navegación por rol
  features/
    dashboard/  KPIs, tabla de folios, filtros, exportación
    ingesta/    split view: texto → campos extraídos con confianza y chips de memoria
  lib/          parser (extracción y confianza), memory (sugerencias), export (CSV/Excel/PDF)
```

## Notas

- Exportación: CSV y Excel (.xls) se descargan; PDF abre la vista de impresión del navegador ("Guardar como PDF").
- La extracción de la ingesta es local (expresiones regulares en `src/lib/parser.ts`). Los pesos de la confianza global están en `WEIGHTS`.
- La memoria de empresas, centros y ubicaciones se guarda en `localStorage`.

## Reportes, administración y detalle de folio

- **Reportes** (admin/supervisor): drill-down Centro de trabajo → Empresa → Técnico → Folios, con % del nivel y % del total, calculado en el cliente a partir de `GET /folios`.
- **Administración** (solo admin): `Empresas` → `/empresa` y `Usuarios y técnicos` → `/usuario` (GET, POST, PATCH `/:id`). En el backend, protege los controladores con `@Roles('admin')`. Campos asumidos: empresa `{nombre, rfc, contacto, telefono, activa}`; usuario `{nombre, expediente, correo, rol, zona, activo, password?}` (la contraseña solo se envía al crear o al restablecerla).
- **Detalle de folio** (Drawer): clic en una fila de Folios/Reportes. Muestra domicilio, terminal y técnico (con distancia técnico–domicilio), texto original (`cadenas_texto`), tags de `campo_memoria` y selector de estado. Edita con `PATCH /folios/:id` (`{estado}` o `{tags}`). Se espera que `GET /folios` devuelva `ubicaciones`, `textoOriginal`, `cadenaId` y `tags`.
