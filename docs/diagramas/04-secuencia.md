# 04 · Diagramas de Secuencia (UML)

## 4.1 Identificación y Registro de Equipo por IP (Técnico y Supervisor)

```mermaid
sequenceDiagram
    autonumber
    actor T as Técnico / Supervisor
    participant UI as dipag-ui (React)
    participant AUTH as AuthController (NestJS)
    participant DB as MySQL 8.4

    T->>UI: Abre la aplicación en su navegador
    UI->>AUTH: POST /acceso-ip (detecta IP real del cliente)
    AUTH->>DB: Busca Usuario activo con esa IP asignada
    alt Equipo aún no registrado
        AUTH-->>UI: disponible=true, sin usuario vinculado
        T->>UI: Captura Nombre y Expediente (ej. T-001) y pulsa Registrar este equipo
        UI->>AUTH: POST /acceso-ip/registrar (nombre, expediente)
        AUTH->>DB: Vincula IP normalizada al usuario y actualiza ultimo_acceso
        AUTH-->>UI: Emite JWT + perfil y permisosEfectivos
    else Equipo ya registrado a un usuario
        AUTH-->>UI: Reconoce usuario (saludo o ingreso automático con JWT)
    end
```

## 4.2 Login Administrador, Control de Bloqueo y Demo Pública en 1 Clic

```mermaid
sequenceDiagram
    autonumber
    actor A as Administrador / Evaluador
    participant UI as dipag-ui (React)
    participant AUTH as AuthController
    participant DB as MySQL 8.4

    alt Acceso Administrador con credenciales
        A->>UI: Ingresa username y password
        UI->>AUTH: POST /login-admin
        AUTH->>DB: Consulta usuario admin y estado bloqueado
        alt Cuenta bloqueada o credenciales erróneas
            AUTH->>DB: Incrementa intentos_fallidos (bloquea al superar umbral)
            AUTH-->>UI: 401 Credenciales inválidas o usuario bloqueado
        else Credenciales válidas (bcrypt)
            AUTH->>DB: Reinicia intentos_fallidos = 0 y guarda ultimo_acceso
            AUTH-->>UI: 200 OK (JWT + todos los permisos)
        end
    else Acceso Demo Pública en 1 clic
        A->>UI: Elige rol en tarjeta Probar Demo (Admin / Supervisor / Técnico)
        UI->>AUTH: POST /login-demo (rol)
        AUTH->>DB: Carga cuenta demo correspondiente
        AUTH-->>UI: JWT con marca demo (protegido por SinDemoGuard en escrituras globales)
    end
```

## 4.3 Ingesta de Cadena Técnica, Casillas de Memoria y Creación de Folio

```mermaid
sequenceDiagram
    autonumber
    actor T as Técnico
    participant UI as Vista Captura (dipag-ui)
    participant TP as TextoProcessorController
    participant FC as FoliosController
    participant DB as MySQL 8.4

    UI->>FC: GET /folios/catalogos (Bearer JWT)
    FC->>DB: Obtiene empresas activas y opciones_memoria activas
    FC-->>UI: Catálogos listos

    T->>UI: Pega cadena técnica (o pulsa Cargar ejemplo) y clic en Extraer datos
    UI->>TP: POST /texto-processor/procesar (texto)
    TP->>TP: Extrae expediente, folio, teléfono, centro, problema y 3 coordenadas
    TP-->>UI: Datos extraídos + porcentaje de confianza + advertencias/sugerencias

    T->>UI: Confirma Empresa, marca casillas del Campo de Memoria y guarda
    UI->>FC: POST /folios/crear_folio (datos + ids de opcionesMemoria)
    FC->>DB: Inserta Folio, relaciones en folio_opciones_memoria y CadenaTexto original
    DB-->>FC: Folio persistido
    FC-->>UI: 201 Created (redirige o actualiza Mi Trabajo)
```

## 4.4 Panel Aislado «Mi Trabajo» (Técnico) vs. Panel General (Supervisor / Admin)

```mermaid
sequenceDiagram
    autonumber
    actor T as Técnico
    actor S as Supervisor / Admin
    participant UI as dipag-ui
    participant FC as FoliosController
    participant DC as DashboardController
    participant DB as MySQL 8.4

    T->>UI: Ingresa con rol tecnico
    UI->>FC: GET /folios/mi-trabajo (Bearer JWT)
    FC->>DB: Filtra exclusivamente folios donde id_usuario = JWT.id_usuario
    FC->>FC: Calcula pendientes, finalizados hoy y distancia Haversine vs radio_zona
    FC-->>UI: Lista Mi Trabajo ordenada del más antiguo al más reciente

    S->>UI: Ingresa con rol supervisor o admin (permiso dashboard)
    UI->>DC: GET /dashboard/estadisticas y /dashboard/folios-centro-trabajo
    UI->>DC: GET /dashboard/ultimos-folios (usa limite_folios de Configuracion)
    DC->>DB: Agrega métricas globales de todos los centros y técnicos
    DC-->>UI: Gráfica pastel por centro, KPIs y tabla global reciente
```

## 4.5 Auditoría Multinivel (Drill-Down 4 Niveles) y Calificador Haversine

```mermaid
sequenceDiagram
    autonumber
    actor S as Supervisor / Admin
    participant UI as Vista Reportes por Niveles
    participant RA as ReportesAvanzadosController
    participant GEO as common/geo.ts
    participant DB as MySQL 8.4

    S->>UI: Nivel 1 - Selecciona periodo (hoy / todo)
    UI->>RA: GET /reportes-avanzados/por-centro-trabajo?periodo=hoy
    RA->>DB: Agrupa totales por centro_trabajo
    RA-->>UI: Centros de trabajo

    S->>UI: Nivel 2 - Clic en un Centro (ej. Centro Tlaxcala)
    UI->>RA: GET /reportes-avanzados/por-empresa/Centro%20Tlaxcala
    RA-->>UI: Empresas con actividad en ese centro

    S->>UI: Nivel 3 - Clic en una Empresa
    UI->>RA: GET /reportes-avanzados/por-tecnico/{empresaId}?centro=...
    RA-->>UI: Técnicos de esa empresa y resumen de cumplimiento

    S->>UI: Nivel 4 - Clic en un Técnico
    UI->>RA: GET /reportes-avanzados/detalle-tecnico/{tecnicoId}
    RA->>DB: Lee folios del técnico y radio_zona_metros de Configuracion
    RA->>GEO: distanciaMetros(ubicacion_domicilio/terminal, ubicacion_tecnico)
    GEO-->>RA: Metros calculados y dictamen (Dentro de zona / Fuera de zona)
    RA-->>UI: Tabla detallada con migas de pan, coordenadas y alertas de zona
```

## 4.6 Calificación de Folio y Exportación Multiformato (Excel, PDF, CSV)

```mermaid
sequenceDiagram
    autonumber
    actor S as Supervisor / Admin
    participant UI as Reporte General (dipag-ui)
    participant RC as ReportesController
    participant DB as MySQL 8.4

    S->>UI: Registra evaluación y observaciones sobre un folio
    UI->>RC: POST /reportes/create-reporte
    RC->>DB: Guarda Reporte vinculado a id_folio e id_usuario
    RC-->>UI: Evaluación registrada

    S->>UI: Elige chips de columnas visibles y formato de salida
    alt Exportar a Excel (.xlsx)
        UI->>RC: GET /reportes/exportar/excel?columnas=folio,tecnico,empresa...
        RC->>DB: Consulta registros filtrados
        RC-->>UI: Stream binario ExcelJS (.xlsx)
    else Exportar a PDF
        UI->>RC: GET /reportes/exportar-pdf
        RC-->>UI: Documento generado con PDFKit / PDFMake
    else Copiar o CSV
        UI->>UI: Formatea tabla seleccionada a CSV / Portapapeles
    end
```

## 4.7 Ajuste de Parámetros Operativos en Caliente (Administrador)

```mermaid
sequenceDiagram
    autonumber
    actor A as Administrador
    participant UI as Vista Configuración / Usuarios
    participant CC as ConfiguracionController
    participant OM as OpcionesMemoriaController
    participant UC as UsuarioController
    participant DB as MySQL 8.4

    A->>UI: Modifica Radio de zona (ej. 200 m) y Últimos X folios (1-100)
    UI->>CC: PUT /configuracion/radio-zona y PUT /configuracion/limite-folios
    CC->>DB: Actualiza clave/valor en tabla configuracion

    A->>UI: Agrega u oculta casilla del campo de memoria
    UI->>OM: POST /opciones-memoria o PATCH /opciones-memoria/{id} (SinDemoGuard)
    OM->>DB: Actualiza catálogo opciones_memoria

    A->>UI: Edita chips de permisos JSON, desbloquea usuario o libera su IP
    UI->>UC: PUT /usuario/{id} (SinDemoGuard)
    UC->>DB: Persiste permisos personalizados y estado de acceso
```
