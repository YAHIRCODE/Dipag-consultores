# Documentación Visual de Arquitectura — Dipag Consultores (`DIPAG · Seguimiento`)

Atlas completo de las **8 vistas formales de ingeniería de software** escritas en [Mermaid](https://mermaid.js.org/) nativo para GitHub, construidas directamente a partir de las entidades TypeORM, controladores y guards de **NestJS 11** (`back-end/`), la SPA en **React 18 + TypeScript** (`dipag-ui/`) y el esquema **MySQL 8.4** (`dipag.sql`).

> Todos los diagramas utilizan sintaxis Mermaid estable y paleta semántica de alto contraste (sin módulos experimentales `C4*` que cruzan flechas ni formas desproporcionadas), garantizando lectura clara tanto en modo claro como oscuro de GitHub.

| # | Documento | Qué documenta | Estándar / Vista |
| :--- | :--- | :--- | :--- |
| **01** | [01-c4-arquitectura.md](./01-c4-arquitectura.md) | Contexto, contenedores (`dipag-ui` + `back-end` + `MySQL 8.4`), componentes NestJS y despliegue Docker | **Modelo C4 (Niveles 1 a 4)** |
| **02** | [02-casos-de-uso.md](./02-casos-de-uso.md) | Modelo de permisos de doble capa (`@Roles` + `PERMISOS` JSON) y casos de uso por actor | **UML Casos de Uso** |
| **03** | [03-clases.md](./03-clases.md) | Entidades TypeORM (8 tablas), utilidades (`geo.ts`, `permisos.ts`), guards y controladores NestJS | **UML Clases** |
| **04** | [04-secuencia.md](./04-secuencia.md) | 7 secuencias: Acceso por IP, Login/Bloqueo, Ingesta de texto, Mi Trabajo, Drill-down 4 niveles, Exportación y Config | **UML Secuencia** |
| **05** | [05-actividades.md](./05-actividades.md) | Autenticación dual, captura asistida, algoritmo Haversine de zona (`200 m`) y auditoría multinivel | **UML Actividades** |
| **06** | [06-estados.md](./06-estados.md) | Ciclo de vida de folios, bloqueo de usuarios, vinculación de equipo IP, cadenas y casillas | **UML Estados** |
| **07** | [07-modelo-entidad-relacion.md](./07-modelo-entidad-relacion.md) | Esquema relacional MySQL 8.4 completo (8 tablas con tipos, `ENUM`, `JSON` y llaves `PK`/`FK`) | **ERD Completo** |
| **08** | [08-flujo-de-datos.md](./08-flujo-de-datos.md) | Flujos de información entre técnicos, supervisores, administradores, procesos y almacenes | **DFD (Niveles 0 y 1)** |
