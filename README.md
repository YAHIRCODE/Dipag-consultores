<div align="center">

# 📋 DIPAG · Seguimiento (Dipag Consultores)

### Plataforma de Seguimiento Operativo en Campo, Ingesta Inteligente de Cadenas Técnicas y Auditoría Geoespacial

*Extracción automatizada de órdenes técnicas, validación de permanencia en zona mediante fórmula esférica de Haversine, control de acceso de doble capa (Rol + Permisos JSON / IP) y reportería multinivel exportable a Excel, PDF y CSV.*

<p>
  <img src="https://img.shields.io/badge/NestJS_11-E0234E?style=for-the-badge&logo=nestjs&logoColor=white" alt="NestJS 11" />
  <img src="https://img.shields.io/badge/TypeScript_5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 18" />
  <img src="https://img.shields.io/badge/Vite_5-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/TypeORM-FE0803?style=for-the-badge&logo=typeorm&logoColor=white" alt="TypeORM" />
  <img src="https://img.shields.io/badge/MySQL_8.4-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL 8.4" />
  <img src="https://img.shields.io/badge/JWT_+_Helmet-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT + Helmet" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
</p>

<p>
  <a href="#-arquitectura-visual-del-sistema-modelo-c4"><strong>Arquitectura C4</strong></a> ·
  <a href="#-atlas-completo-de-diagramas-8-vistas-uml--c4--erd"><strong>8 Vistas UML & ERD</strong></a> ·
  <a href="#-seguridad-geolocalización-e-ingeniería-de-dominio"><strong>Ingeniería y Seguridad</strong></a> ·
  <a href="#-flujos-críticos-del-sistema"><strong>Flujos de Secuencia</strong></a> ·
  <a href="#-inicio-rápido-y-modo-demo"><strong>Inicio Rápido</strong></a>
</p>

</div>

---

## 🎯 ¿Qué problema resuelve DIPAG · Seguimiento?

En operaciones de soporte e instalación en campo, los despachos suelen compartirse como **cadenas de texto no estructuradas** y resulta difícil auditar si el técnico cerró el folio realmente en la ubicación del domicilio/terminal o fuera de cobertura. **DIPAG · Seguimiento** digitaliza todo el flujo:

* **⚡ Ingesta Asistida (`TextoProcessor`):** Convierte cadenas técnicas crudas en datos estructurados (expediente, folio, teléfono, centro de trabajo, tipo de falla y 3 pares de coordenadas GPS) calculando porcentaje de confianza y advertencias antes de guardar.
* **📍 Calificador Geoespacial Haversine:** Mide automáticamente la distancia en metros entre el domicilio/terminal y la ubicación reportada por el técnico, marcando alertas fuera del radio configurable (ej. `200 m`).
* **🔎 Supervisión Multinivel (Drill-Down de 4 Niveles):** Permite auditar en segundos desde **Centro de trabajo → Empresa → Técnico → Detalle de folios y coordenadas**, además de exportar reportes dinámicos a **Excel (`.xlsx`), PDF, CSV y portapapeles**.
* **🔐 Acceso Ágil en Campo + Gobierno Administrativo:** Identificación rápida de terminales por **IP registrada** para técnicos/supervisores, login robusto `bcrypt + JWT` con bloqueo por intentos fallidos para administradores, permisos modulares `JSON` por usuario y **modo Demo Pública en 1 clic** protegido por `SinDemoGuard`.

---

## 📦 Estructura del Repositorio

| Directorio / Archivo | Rol en el Proyecto | Tecnologías Clave |
| :--- | :--- | :--- |
| 📂 [`back-end/`](./back-end/) | **API REST Modular** | NestJS 11, TypeScript 5, TypeORM, Passport JWT, Helmet, Rate Limit, Joi, ExcelJS, PDFKit/PDFMake, Jest. |
| 🌐 [`dipag-ui/`](./dipag-ui/) | **Aplicación Web SPA** | React 18, TypeScript, Vite 5, Tailwind CSS, Lucide Icons, Nginx (`Dockerfile` + `nginx.conf`). |
| 📐 [`docs/diagramas/`](./docs/diagramas/) | **Atlas de Ingeniería (8 Vistas)** | Documentación visual completa en Mermaid nativo: C4 (4 niveles), Casos de Uso, Clases, Secuencia, Actividades, Estados, ERD y DFD. |
| 🛠️ [`scripts/`](./scripts/) y [`DEMO.md`](./DEMO.md) | **Automatización y Respaldos** | `scripts/demo.sh` (levanta entorno con datos del día) y `scripts/respaldo.sh` (`mysqldump .sql.gz` verificado + `rclone`). |

---

## 🏗️ Arquitectura Visual del Sistema (Modelo C4)

```mermaid
flowchart TB
    classDef actor fill:#FEF3C7,stroke:#D97706,stroke-width:2px,color:#78350F
    classDef client fill:#ECFDF5,stroke:#059669,stroke-width:2px,color:#064E3B
    classDef backend fill:#EFF6FF,stroke:#2563EB,stroke-width:2px,color:#1E3A8A
    classDef data fill:#EEF2FF,stroke:#4F46E5,stroke-width:2px,color:#1E1B4B
    classDef external fill:#F5F3FF,stroke:#7C3AED,stroke-width:2px,color:#4C1D95

    subgraph Actores["👥 Usuarios por Rol"]
        TEC["Técnico de Campo (Captura de cadenas, casillas de memoria y panel Mi Trabajo)"]:::actor
        SUP["Supervisor (Panel General, drill-down de 4 niveles, calificación y reportes)"]:::actor
        ADM["Administrador (Usuarios, permisos JSON, liberación de IP, empresas y radio de zona)"]:::actor
    end

    subgraph Contenedores["🐳 Plataforma DIPAG (Docker Compose)"]
        UI["Front-end SPA dipag-ui (React 18 + TypeScript + Vite 5 + Tailwind CSS en Nginx :8080)"]:::client
        API["API Modular back-end (NestJS 11 + TypeORM + JWT + RolesGuard + PermisosGuard + SinDemoGuard)"]:::backend
        GEO["Motor Interno: TextoProcessor + Calificador Geoespacial Haversine (common/geo.ts)"]:::backend
        DB[("MySQL 8.4 (8 tablas: usuarios, empresas, folios, memoria, cadenas, reportes, config)")]:::data
    end

    subgraph Salidas["📄 Entregables y Respaldos"]
        DOCS["Exportación Multiformato (Excel .xlsx · PDF · CSV · Portapapeles)"]:::external
        BKP["Respaldos Verificados (.sql.gz local + soporte rclone)"]:::external
    end

    TEC & SUP & ADM -->|"HTTP / HTTPS"| UI
    UI -->|"REST JSON + Bearer JWT / Acceso por IP"| API
    API -->|"Parseo de texto y cálculo de metros"| GEO
    API -->|"TypeORM (UTC, synchronize: false)"| DB
    API -->|"ExcelJS / PDFMake / PDFKit"| DOCS
    DB -.->|"scripts/respaldo.sh"| BKP
```

---

## 🗺️ Atlas Completo de Diagramas (8 Vistas UML / C4 / ERD)

> [!TIP]
> Todos los documentos dentro de [`docs/diagramas/`](./docs/diagramas/) se renderizan automáticamente en GitHub.

| # | Vista de Ingeniería | Archivo | Contenido Detallado |
| :-: | :--- | :--- | :--- |
| **01** | **Arquitectura C4 (Niveles 1–4)** | [`01-c4-arquitectura.md`](./docs/diagramas/01-c4-arquitectura.md) | Contexto, Contenedores, los 11 módulos/controladores internos de NestJS y Despliegue Docker. |
| **02** | **Casos de Uso (UML)** | [`02-casos-de-uso.md`](./docs/diagramas/02-casos-de-uso.md) | Matriz de autorización de doble capa y casos de uso para Técnico, Supervisor, Admin y Demo. |
| **03** | **Diagramas de Clases (UML)** | [`03-clases.md`](./docs/diagramas/03-clases.md) | Entidades TypeORM, guardias (`RolesGuard`, `PermisosGuard`, `SinDemoGuard`), `geo.ts` y servicios. |
| **04** | **Diagramas de Secuencia (UML)** | [`04-secuencia.md`](./docs/diagramas/04-secuencia.md) | 7 secuencias paso a paso: Acceso IP, Login/Bloqueo, Ingesta, Mi Trabajo, 4 Niveles, Exportación y Config. |
| **05** | **Diagramas de Actividades (UML)** | [`05-actividades.md`](./docs/diagramas/05-actividades.md) | Flujo de autenticación dual, extracción de texto, algoritmo Haversine y auditoría jerárquica. |
| **06** | **Máquinas de Estado (UML)** | [`06-estados.md`](./docs/diagramas/06-estados.md) | Estados de folios, bloqueo de cuentas, vínculo IP de equipos, cadenas y casillas de memoria. |
| **07** | **Entidad-Relación (MySQL 8.4)** | [`07-modelo-entidad-relacion.md`](./docs/diagramas/07-modelo-entidad-relacion.md) | Esquema relacional completo de las 8 tablas con tipos de datos, `ENUM`, `JSON` y llaves `PK`/`FK`. |
| **08** | **Flujo de Datos (DFD 0 y 1)** | [`08-flujo-de-datos.md`](./docs/diagramas/08-flujo-de-datos.md) | Contexto, 7 procesos operativos y 6 almacenes de datos del sistema. |

---

## 🛡️ Seguridad, Geolocalización e Ingeniería de Dominio

| Pilar Técnico | Implementación Real en el Código |
| :--- | :--- |
| **Autorización de Doble Capa (`Rol + JSON`)** | `RolesGuard` aplica el techo jerárquico (`admin`, `supervisor`, `tecnico`) y `PermisosGuard` evalúa `usuarios.permisos` (`dashboard`, `folios`, `captura`, `reportes`, `reportes_avanzados`) mediante `permisosEfectivos()`. |
| **Aislamiento de Vista Operativa** | Los técnicos trabajan sobre **«Mi trabajo»** (`/folios/mi-trabajo`), filtrando en servidor únicamente los folios asociados a su `JWT.id_usuario`, mientras que el **Panel General** queda reservado a supervisores y administradores. |
| **Validación Geoespacial Haversine** | `common/geo.ts` distingue coordenadas GPS reales de direcciones postales mediante regex anclada y calcula la distancia esférica exacta en metros frente a `radio_zona_metros` (configurable en caliente, default `200 m`). |
| **Endurecimiento de API y Entorno** | Arranque validado con esquema **Joi** (aborta si falta `JWT_SECRET >= 32 chars` o credenciales DB), cabeceras **Helmet**, `express-rate-limit`, `bcrypt`, bloqueo por `intentos_fallidos` y `SinDemoGuard` para proteger la demo pública. |

---

## ⚡ Flujos Críticos del Sistema

### 1. Ingesta Inteligente de Cadena Técnica y Casillas de Memoria

```mermaid
sequenceDiagram
    autonumber
    actor T as Técnico
    participant UI as Vista Captura (dipag-ui)
    participant TP as TextoProcessorController
    participant FC as FoliosController
    participant DB as MySQL 8.4

    T->>UI: Pega cadena técnica de despacho y pulsa Extraer datos
    UI->>TP: POST /texto-processor/procesar (Bearer JWT)
    TP->>TP: Extrae expediente, folio, teléfono, centro, falla y 3 coordenadas GPS
    TP-->>UI: Datos estructurados + nivel de confianza + advertencias

    T->>UI: Selecciona Empresa y marca casillas activas del Campo de Memoria
    UI->>FC: POST /folios/crear_folio (datos + opcionesMemoria)
    FC->>DB: Persiste Folio, relación folio_opciones_memoria y CadenaTexto original
    DB-->>FC: Registro confirmado
    FC-->>UI: 201 Created (actualiza Mi Trabajo con evaluación de zona)
```

### 2. Auditoría Multinivel (4 Niveles) con Cálculo Haversine en Tiempo Real

```mermaid
sequenceDiagram
    autonumber
    actor S as Supervisor / Admin
    participant UI as Reportes por Niveles
    participant RA as ReportesAvanzadosController
    participant GEO as common/geo.ts (Haversine)
    participant DB as MySQL 8.4

    S->>UI: Nivel 1 - Consulta resumen por Centro de Trabajo (?periodo=hoy|todo)
    UI->>RA: GET /reportes-avanzados/por-centro-trabajo
    RA-->>UI: Métricas por centro
    S->>UI: Nivel 2 y 3 - Filtra Empresa -> Técnico
    UI->>RA: GET /por-empresa/{centro} -> GET /por-tecnico/{empresaId}
    RA-->>UI: Desempeño por técnico
    S->>UI: Nivel 4 - Inspecciona folios del técnico
    UI->>RA: GET /reportes-avanzados/detalle-tecnico/{tecnicoId}
    RA->>DB: Consulta folios y radio_zona_metros vigente
    RA->>GEO: Calcula distanciaMetros() entre domicilio/terminal y técnico
    GEO-->>RA: Metros exactos y dictamen (Dentro de zona / Fuera de zona)
    RA-->>UI: Tabla auditada lista para calificar o exportar a Excel / PDF / CSV
```

### 3. Modelo Entidad-Relación (8 Tablas en MySQL 8.4)

```mermaid
erDiagram
    EMPRESAS ||--o{ USUARIOS : adscribe
    EMPRESAS ||--o{ FOLIOS : contratista
    USUARIOS ||--o{ FOLIOS : captura_tecnico
    USUARIOS ||--o{ REPORTES : califica_supervisor
    FOLIOS ||--o{ CADENAS_TEXTO : texto_original
    FOLIOS ||--o{ REPORTES : evaluaciones
    FOLIOS ||--o{ FOLIO_OPCIONES_MEMORIA : selecciona
    OPCIONES_MEMORIA ||--o{ FOLIO_OPCIONES_MEMORIA : casilla_activa
```

---

## 🚀 Inicio Rápido y Modo Demo

### Opción A · Despliegue Completo con Docker Compose

```bash
# Configura back-end/.env a partir de back-end/.env.example (DB_*, JWT_SECRET de 32+ caracteres)
cp back-end/.env.example back-end/.env

# Levanta MySQL 8.4, API NestJS y Front-end React con Nginx en http://localhost:8080
docker compose up -d --build
```

### Opción B · Entorno Interactivo de Demostración (`scripts/demo.sh`)

Levanta MySQL de desarrollo, siembra folios con fecha actual (incluyendo casos dentro y fuera del radio de `200 m`) e inicia API + SPA en **`http://localhost:5180`**:

```bash
./scripts/demo.sh

# Ejecutar pruebas unitarias del backend (incluye geo.spec.ts, permisos.spec.ts, acceso-ip.spec.ts)
cd back-end && npm test

# Generar respaldo comprimido y verificado en respaldos/
./scripts/respaldo.sh
```

Para consultar el guion completo de presentación por rol (**Técnico**, **Supervisor** y **Administrador**), revisa [`DEMO.md`](./DEMO.md).
