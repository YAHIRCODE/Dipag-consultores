# 02 · Diagramas de Casos de Uso (UML)

El sistema implementa autorización de **doble capa**: el rol (`@Roles`) establece el techo operativo y la columna `usuarios.permisos` (`JSON`) permite al administrador habilitar o restringir módulos individuales por usuario (`@RequierePermiso`).

## Matriz de Roles y Permisos por Módulo (`common/permisos.ts`)

| Módulo / Capacidad | Permiso Requerido | Administrador | Supervisor (Default) | Técnico (Default) |
| :--- | :---: | :---: | :---: | :---: |
| **Panel General** (pastel por centro, top técnicos, últimos X folios) | `dashboard` | ✅ *(siempre)* | ✅ | ❌ *(usa Mi Trabajo)* |
| **Mi Trabajo** (mis folios pendientes, finalizados y alerta de zona) | `folios` | ❌ *(vista de técnico)* | ❌ | ✅ |
| **Listado y gestión de folios** (`/folios/listar_folios`) | `folios` | ✅ *(siempre)* | ✅ | ✅ *(solo propios)* |
| **Captura e ingesta de cadena de texto** (`TextoProcessor` + memoria) | `captura` | ✅ *(siempre)* | ❌ *(habilitable)* | ✅ |
| **Reporte General y exportación** (Excel, PDF, CSV, copiar columnas) | `reportes` | ✅ *(siempre)* | ✅ | ❌ *(habilitable)* |
| **Reportes por 4 Niveles** (Centro → Empresa → Técnico → Detalle Geo) | `reportes_avanzados` | ✅ *(siempre)* | ✅ | ❌ *(habilitable)* |
| **Usuarios, permisos JSON, desbloqueo y liberación de equipo IP** | Solo `@Roles('admin')` | ✅ *(protegido `SinDemoGuard`)* | ❌ | ❌ |
| **Catálogo de empresas, casillas de memoria y radio de zona (`m`)** | Solo `@Roles('admin')` | ✅ *(protegido `SinDemoGuard`)* | ❌ | ❌ |

## 2.1 Técnico de Campo

```mermaid
flowchart LR
    T["Actor: Técnico"]
    subgraph SIS_TEC["Sistema DIPAG - Operación de Campo"]
        direction TB
        T1(["Registrar mi equipo por IP con nombre y expediente"])
        T2(["Entrar con saludo automático desde equipo registrado"])
        T3(["Consultar panel Mi Trabajo (pendientes, hoy y alertas de zona)"])
        T4(["Pegar cadena técnica y extraer datos automáticamente"])
        T5(["Revisar advertencias, sugerencias y nivel de confianza"])
        T6(["Seleccionar empresa y marcar casillas del campo de memoria"])
        T7(["Guardar folio y actualizar su estatus operativo"])
    end
    T --- T1 & T2 & T3 & T4 & T6 & T7
    T4 -.->|"include"| T5
    T7 -.->|"include"| T4
    T7 -.->|"include"| T6
```

## 2.2 Supervisor Operativo

```mermaid
flowchart LR
    S["Actor: Supervisor"]
    subgraph SIS_SUP["Sistema DIPAG - Supervisión y Auditoría Geoespacial"]
        direction TB
        S1(["Iniciar sesión por equipo IP o credenciales"])
        S2(["Monitorear Panel General y gráfica por centro de trabajo"])
        S3(["Navegar reporte multinivel: Centro -> Empresa -> Técnico -> Folios"])
        S4(["Auditar distancia Haversine entre domicilio, terminal y técnico"])
        S5(["Emitir calificación y observaciones sobre un folio"])
        S6(["Filtrar columnas dinámicas en Reporte General"])
        S7(["Exportar reportes a Excel, PDF, CSV o portapapeles"])
    end
    S --- S1 & S2 & S3 & S5 & S6 & S7
    S3 -.->|"include"| S4
    S7 -.->|"include"| S6
```

## 2.3 Administrador

```mermaid
flowchart LR
    A["Actor: Administrador"]
    subgraph SIS_ADM["Sistema DIPAG - Gobierno, Seguridad y Configuración"]
        direction TB
        A1(["Autenticarse con usuario y contraseña bcrypt"])
        A2(["Crear y editar usuarios asignando chips de permisos JSON"])
        A3(["Desbloquear cuentas con intentos fallidos acumulados"])
        A4(["Liberar vínculo IP de un equipo asignado"])
        A5(["Administrar catálogo de empresas contratistas"])
        A6(["Agregar, mostrar u ocultar casillas del campo de memoria"])
        A7(["Configurar radio de zona en metros (Haversine)"])
        A8(["Ajustar límite X de últimos folios visibles en el Panel"])
        A9(["Acceder a todos los tableros, reportes y exportaciones"])
    end
    A --- A1 & A2 & A3 & A4 & A5 & A6 & A7 & A8 & A9
```

## 2.4 Modo Demo Pública (`SinDemoGuard`)

```mermaid
flowchart LR
    V["Actor: Visitante / Evaluador"]
    subgraph SIS_DEM["Sistema DIPAG - Demostración Interactiva Segura"]
        direction TB
        D1(["Ingresar con un clic como Admin, Supervisor o Técnico Demo"])
        D2(["Probar extracción de cadenas con botón Cargar ejemplo"])
        D3(["Explorar drill-down de 4 niveles con folios dentro y fuera de zona"])
        D4(["Bloquear altas/borrados globales en sesión Admin Demo (SinDemoGuard)"])
    end
    V --- D1 & D2 & D3
    D1 -.->|"include"| D4
```
