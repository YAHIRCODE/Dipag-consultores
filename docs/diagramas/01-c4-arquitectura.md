# 01 · Arquitectura con el Modelo C4

Sistema **DIPAG · Seguimiento (Dipag Consultores)**. Cuatro niveles jerárquicos: **Contexto → Contenedores → Componentes → Despliegue** con paleta semántica compatible con modo claro y oscuro de GitHub.

## Nivel 1 · Contexto del Sistema

Quién opera **DIPAG · Seguimiento** y qué artefactos externos consume o produce.

```mermaid
flowchart TB
    classDef actor fill:#FEF3C7,stroke:#D97706,stroke-width:2px,color:#78350F
    classDef core fill:#ECFEFF,stroke:#0891B2,stroke-width:2.5px,color:#164E63
    classDef external fill:#F5F3FF,stroke:#7C3AED,stroke-width:2px,color:#4C1D95

    subgraph Actores["👥 Actores de la Operación"]
        TEC["Técnico de Campo (Captura cadenas técnicas, marca casillas de memoria y gestiona Mi Trabajo)"]:::actor
        SUP["Supervisor Operativo (Monitorea Panel General, audita 4 niveles, califica folios y exporta)"]:::actor
        ADM["Administrador (Gestiona usuarios, permisos JSON, liberación de IP, empresas y radio de zona)"]:::actor
    end

    DIPAG["📋 Sistema DIPAG · Seguimiento (Ingesta inteligente de folios, validación geoespacial Haversine y reportería multinivel)"]:::core

    subgraph Entradas_Salidas["🔌 Fuentes y Entregables"]
        TXT["Cadenas Técnicas de Despacho (Texto estructurado con expediente, coordenadas y terminal)"]:::external
        DOCS["Reportes Ejecutivos Exportados (Archivos Excel .xlsx, PDF, CSV y Portapapeles)"]:::external
        BKP["Respaldos Comprimidos (Volcados MySQL .sql.gz locales y destino opcional rclone)"]:::external
    end

    TEC -->|"Pega cadena técnica y actualiza folios"| DIPAG
    SUP -->|"Audita distancias de zona y califica"| DIPAG
    ADM -->|"Configura seguridad, empresas y parámetros"| DIPAG
    TXT -.->|"Insumo de captura"| TEC
    DIPAG -->|"Genera bajo demanda"| DOCS
    DIPAG -->|"scripts/respaldo.sh"| BKP
```

## Nivel 2 · Contenedores

Arquitectura desacoplada entre SPA en React + TypeScript, API modular en NestJS 11 y MySQL 8.4.

```mermaid
flowchart TB
    classDef actor fill:#FEF3C7,stroke:#D97706,stroke-width:2px,color:#78350F
    classDef client fill:#ECFDF5,stroke:#059669,stroke-width:2px,color:#064E3B
    classDef backend fill:#EFF6FF,stroke:#2563EB,stroke-width:2px,color:#1E3A8A
    classDef data fill:#EEF2FF,stroke:#4F46E5,stroke-width:2px,color:#1E1B4B
    classDef external fill:#F5F3FF,stroke:#7C3AED,stroke-width:2px,color:#4C1D95

    USR["Técnico · Supervisor · Administrador (Navegador Web)"]:::actor

    subgraph Docker["🐳 Entorno Contenedorizado (Docker Compose / scripts/demo.sh)"]
        UI["dipag-ui (:8080 / :5180) (React 18 + TypeScript + Vite 5 + Tailwind CSS servido por Nginx)"]:::client
        API["back-end (:3000) (NestJS 11 + TypeORM + Passport JWT + Helmet + RateLimit + Joi)"]:::backend
        DB[("MySQL 8.4 (:3308 -> :3306) (Folios, usuarios, permisos JSON, empresas, memoria y reportes)")]:::data
    end

    EXP["Motores Documentales en Servidor (ExcelJS, PDFKit, PDFMake y json2csv)"]:::external

    USR -->|"HTTP / HTTPS"| UI
    UI -->|"REST JSON + Bearer JWT / Detección de IP"| API
    API -->|"TypeORM (synchronize: false, UTC)"| DB
    API -->|"Generación de binarios y streams"| EXP
```

## Nivel 3 · Componentes Internos del Backend (`back-end/src`)

Módulos, guardias de seguridad de doble capa y servicios de dominio en **NestJS 11**.

```mermaid
flowchart TB
    classDef client fill:#ECFDF5,stroke:#059669,stroke-width:2px,color:#064E3B
    classDef guard fill:#FEF2F2,stroke:#DC2626,stroke-width:2px,color:#7F1D1D
    classDef comp fill:#EFF6FF,stroke:#2563EB,stroke-width:2px,color:#1E3A8A
    classDef util fill:#FFF7ED,stroke:#EA580C,stroke-width:2px,color:#7C2D12
    classDef data fill:#EEF2FF,stroke:#4F46E5,stroke-width:2px,color:#1E1B4B

    UI["dipag-ui (SPA React 18 + SessionContext)"]:::client

    subgraph NestJS["⚙️ API NestJS 11 (AppModule)"]
        MW["Seguridad HTTP (Helmet, CORS validado por Joi, express-rate-limit, ValidationPipe)"]:::guard
        GRD["Guardias NestJS (AuthGuard JWT, RolesGuard, PermisosGuard, SinDemoGuard)"]:::guard

        AUTH["AuthModule (Login Admin/Sup/Tec, Acceso por IP, Registro de Equipo y Demo 1-clic)"]:::comp
        TXT["TextoProcessorModule (Extrae campos, coordenadas, nivel de confianza y advertencias)"]:::comp
        FOL["FoliosModule + OpcionesMemoria (CRUD folios, panel Mi Trabajo y casillas de memoria)"]:::comp
        DSH["DashboardModule (Folios por centro, últimos X folios, estadísticas y top técnicos)"]:::comp
        RA["ReportesAvanzadosModule (Drill-down 4 niveles: Centro -> Empresa -> Técnico -> Detalle)"]:::comp
        REP["ReportesModule (Calificaciones y exportación ExcelJS, PDFKit/PDFMake y CSV)"]:::comp
        ADM_MOD["UsuariosModule + EmpresasModule + ConfiguracionModule (Permisos JSON y parámetros)"]:::comp

        GEO["common/geo.ts (Parser de coordenadas y distancia esférica Haversine vs radio_zona_metros)"]:::util
        PRM["common/permisos.ts (Cálculo de permisosEfectivos por rol y lista JSON por usuario)"]:::util
        ORM["Entidades TypeORM (Usuario, Empresa, Folio, OpcionMemoria, CadenaTexto, Reporte, Configuracion)"]:::comp
    end

    DB[("MySQL 8.4")]:::data

    UI -->|"Petición HTTP"| MW
    MW --> GRD
    GRD --> AUTH & TXT & FOL & DSH & RA & REP & ADM_MOD
    GRD -.->|"Evalúa módulos"| PRM
    FOL -->|"Valida y extrae"| TXT
    RA & FOL & DSH -->|"Evalúa distancia en metros"| GEO
    AUTH & FOL & DSH & RA & REP & ADM_MOD --> ORM
    ORM -->|"SQL"| DB
```

## Nivel 4 · Topología de Despliegue y Operación

Soporta despliegue reproducible mediante **Docker Compose** (`docker-compose.yml`) y entorno automatizado de demostración (`scripts/demo.sh`) con respaldos verificados (`scripts/respaldo.sh`).

```mermaid
flowchart LR
    classDef client fill:#ECFDF5,stroke:#059669,stroke-width:2px,color:#064E3B
    classDef infra fill:#EFF6FF,stroke:#2563EB,stroke-width:2px,color:#1E3A8A
    classDef data fill:#EEF2FF,stroke:#4F46E5,stroke-width:2px,color:#1E1B4B

    subgraph Red["🖥️ Equipos de Operación"]
        PC_TEC["Terminal de Técnico (IP registrada al expediente T-00X)"]:::client
        PC_SUP["Equipo de Supervisor / Admin (Sesión JWT independiente por pestaña)"]:::client
    end

    subgraph Host["☁️ Servidor / Host Docker (docker-compose.yml)"]
        NGX["Contenedor web: Nginx (:8080 -> :80) (Sirve build estático de dipag-ui)"]:::infra
        NEST["Contenedor api: Node / NestJS (:3000) (TRUST_PROXY=1, DB_TIMEZONE=Z, Joi Config)"]:::infra
        MYSQL[("Contenedor db: MySQL 8.4 (:3308 -> :3306) (Volumen persistente dipag-compose-data)")]:::data
        BKP[("Volumen respaldos/ (mysqldump .sql.gz + envío opcional rclone)")]:::data
    end

    PC_TEC & PC_SUP -->|"HTTP :8080"| NGX
    PC_TEC & PC_SUP -->|"API REST"| NEST
    NEST -->|"TCP 3306 (healthcheck mysqladmin)"| MYSQL
    MYSQL -.->|"scripts/respaldo.sh"| BKP
```
