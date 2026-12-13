# 03 · Diagramas de Clases (UML)

Clases reales del backend en `back-end/src` (**NestJS 11 + TypeORM**).

## 3.1 Entidades de Dominio (TypeORM + MySQL 8.4)

```mermaid
classDiagram
    direction LR
    class Empresa {
        +int id_empresa
        +String nombre
        +String expediente
        +String direccion
        +String telefono
        +String email
        +String contacto_principal
        +boolean activo
        +Date creado_en
    }
    class Usuario {
        +int id_usuario
        +String nombre
        +String username
        +String password
        +String expediente
        +String ip
        +String telefono
        +String rol
        +String email
        +String[] permisos
        +boolean activo
        +Date ultimo_acceso
        +int intentos_fallidos
        +boolean bloqueado
    }
    class Folio {
        +int id_folio
        +Date fecha_creacion
        +Date fecha_actualizacion
        +String campo_memoria
        +String folio_codigo
        +boolean uso_app
        +String tipo_problema
        +String status
        +String telefono_cliente
        +String centro_trabajo
        +String ubicacion_domicilio
        +String ubicacion_terminal
        +String ubicacion_tecnico
    }
    class OpcionMemoria {
        +int id
        +String descripcion
        +boolean activo
        +Date creado_en
    }
    class CadenaTexto {
        +int id_cadena
        +String texto_original
        +boolean procesado
        +Date creado_en
    }
    class Reporte {
        +int id_reporte
        +String calificacion
        +String observaciones
        +boolean exportado
        +String formato_exportado
        +Date fecha_reporte
    }
    class Configuracion {
        +String clave
        +String valor
        +Date actualizado_en
    }

    Empresa "0..1" --> "*" Usuario : adscribe
    Empresa "1" --> "*" Folio : pertenece_a
    Usuario "1" --> "*" Folio : captura_tecnico
    Folio "*" --> "*" OpcionMemoria : folio_opciones_memoria
    Folio "1" --> "*" CadenaTexto : texto_origen
    Folio "1" --> "*" Reporte : evaluado_en
    Usuario "1" --> "*" Reporte : califica_supervisor
```

## 3.2 Seguridad, Guardias y Utilidades Geoespaciales

```mermaid
classDiagram
    direction TB
    class JwtStrategy {
        +validate(payload)
    }
    class RolesGuard {
        +canActivate(context) boolean
    }
    class PermisosGuard {
        +canActivate(context) boolean
    }
    class SinDemoGuard {
        +canActivate(context) boolean
    }
    class PermisosHelper {
        <<common_permisos>>
        +PERMISOS
        +PERMISOS_POR_ROL
        +permisosEfectivos(rol, asignados) String[]
    }
    class GeoHelper {
        <<common_geo>>
        +leerCoordenadas(texto) Punto
        +distanciaMetros(a, b) number
        +calificar(distancia, radioMetros) String
    }

    PermisosGuard ..> PermisosHelper : calcula_acceso
    RolesGuard ..> JwtStrategy : lee_usuario_jwt
    SinDemoGuard ..> JwtStrategy : protege_cuenta_demo
```

## 3.3 Controladores y Servicios de Aplicación (NestJS 11)

```mermaid
classDiagram
    direction TB
    class AuthController {
        +perfil()
        +loginAdmin()
        +loginTecnico()
        +loginSupervisor()
        +loginDemo()
        +accesoPorIp()
        +registrarEquipo()
    }
    class TextoProcessorController {
        +procesarTexto()
        +validarDatos()
    }
    class TextoProcessorService {
        +procesarCadenaTexto(texto)
        +validarDatosCompletos(datos)
    }
    class FoliosController {
        +getOpcionesMemoria()
        +create()
        +catalogos()
        +findAll()
        +miTrabajo()
    }
    class FoliosService {
        +crearParaUsuario()
        +findAll()
        +miTrabajo()
    }
    class DashboardController {
        +getFoliosPorCentroTrabajo()
        +getUltimosFolios()
        +getEstadisticas()
        +getTopTecnicos()
    }
    class ReportesAvanzadosController {
        +porCentro()
        +porEmpresa()
        +porTecnico()
        +detalleTecnico()
    }
    class ReportesController {
        +create()
        +findAll()
        +getGeneralReport()
        +exportExcel()
        +exportarPDF()
    }
    class ConfiguracionController {
        +getLimiteFolios()
        +setLimiteFolios()
        +getRadioZona()
        +setRadioZona()
    }
    class UsuarioController {
        +create()
        +findAll()
        +findOne()
        +update()
        +remove()
    }
    class OpcionesMemoriaController {
        +listar()
        +crear()
        +actualizar()
    }
    class EmpresasController {
        +create()
        +findAll()
        +update()
        +remove()
    }

    TextoProcessorController --> TextoProcessorService
    FoliosController --> FoliosService
    FoliosController --> TextoProcessorService
```
