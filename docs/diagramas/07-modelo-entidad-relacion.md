# 07 · Modelo Entidad-Relación (MySQL 8.4)

Esquema relacional completo de **Dipag Consultores** (`synchronize: false`, codificación `utf8mb4_0900_ai_ci`, zona horaria `UTC` en contenedor).

* **Relación muchos-a-muchos:** `folios` y `opciones_memoria` se enlazan mediante la tabla pivote `folio_opciones_memoria` (`ON DELETE CASCADE`), conservando además el resumen textual en `folios.campo_memoria`.
* **Permisos flexibles:** `usuarios.permisos` almacena un arreglo `JSON` opcional; cuando es `NULL`, se aplican los permisos base del `ENUM('admin', 'tecnico', 'supervisor')`.

## 7.1 Esquema Completo (8 Tablas)

```mermaid
erDiagram
    empresas ||--o{ usuarios : adscribe
    empresas ||--o{ folios : cliente_contratista
    usuarios ||--o{ folios : registra_tecnico
    usuarios ||--o{ reportes : evalua_supervisor
    folios ||--o{ cadenas_texto : respalda_origen
    folios ||--o{ reportes : recibe_calificacion
    folios ||--o{ folio_opciones_memoria : marca
    opciones_memoria ||--o{ folio_opciones_memoria : cataloga

    empresas {
        int id_empresa PK
        varchar nombre
        varchar expediente
        varchar direccion
        varchar telefono
        varchar email
        varchar contacto_principal
        tinyint activo
        timestamp creado_en
    }
    usuarios {
        int id_usuario PK
        int id_empresa FK
        varchar nombre
        varchar username
        varchar password
        varchar expediente
        varchar ip
        varchar telefono
        enum rol "admin tecnico supervisor"
        varchar email
        json permisos "dashboard folios captura reportes reportes_avanzados"
        tinyint activo
        timestamp ultimo_acceso
        int intentos_fallidos
        tinyint bloqueado
        timestamp creado_en
        timestamp actualizado_en
    }
    folios {
        int id_folio PK
        int id_usuario FK
        int id_empresa FK
        varchar folio_codigo
        timestamp fecha_creacion
        timestamp fecha_actualizacion
        text campo_memoria
        tinyint uso_app
        varchar tipo_problema
        enum status "proceso finalizado no_terminado"
        varchar telefono_cliente
        varchar centro_trabajo
        text ubicacion_domicilio
        text ubicacion_terminal
        text ubicacion_tecnico
    }
    opciones_memoria {
        int id PK
        varchar descripcion
        tinyint activo
        timestamp creado_en
    }
    folio_opciones_memoria {
        int folio_id PK,FK
        int opcion_id PK,FK
    }
    cadenas_texto {
        int id_cadena PK
        int id_folio FK
        text texto_original
        tinyint procesado
        timestamp creado_en
    }
    reportes {
        int id_reporte PK
        int id_folio FK
        int id_usuario FK
        varchar calificacion
        text observaciones
        tinyint exportado
        varchar formato_exportado
        timestamp fecha_reporte
    }
    configuracion {
        varchar clave PK "limite_folios radio_zona_metros"
        varchar valor
        timestamp actualizado_en
    }
```
