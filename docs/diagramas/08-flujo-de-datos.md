# 08 · Diagramas de Flujo de Datos (DFD)

## Nivel 0 · Diagrama de Contexto

```mermaid
flowchart LR
    TEC["Técnico de Campo"]
    SUP["Supervisor Operativo"]
    ADM["Administrador"]

    SYS(["0 Sistema DIPAG · Seguimiento"])

    TEC -->|"Registro de equipo IP, cadena técnica y casillas de memoria"| SYS
    SYS -->|"Datos extraídos, lista Mi Trabajo y alertas de zona"| TEC

    SUP -->|"Consultas por niveles, calificaciones y filtros de columnas"| SYS
    SYS -->|"Panel General, distancias Haversine y archivos Excel/PDF/CSV"| SUP

    ADM -->|"Usuarios, permisos JSON, empresas, casillas y radio en metros"| SYS
    SYS -->|"Estado de cuentas, bloqueos, equipos IP y auditoría global"| ADM
```

## Nivel 1 · Procesos y Almacenes de Datos

```mermaid
flowchart TB
    TEC["Técnico"]
    SUP["Supervisor"]
    ADM["Administrador"]

    P1(["1. Autenticación Dual, IP y Permisos JSON"])
    P2(["2. Procesamiento e Ingesta de Cadena Técnica"])
    P3(["3. Gestión de Folios y Panel Mi Trabajo"])
    P4(["4. Calificador Geoespacial Haversine"])
    P5(["5. Dashboard y Drill-Down de 4 Niveles"])
    P6(["6. Evaluación y Exportación Excel / PDF / CSV"])
    P7(["7. Administración de Catálogos y Parámetros"])

    D1[("D1 Usuarios y Permisos")]
    D2[("D2 Empresas")]
    D3[("D3 Folios y Cadenas de Texto")]
    D4[("D4 Opciones de Memoria")]
    D5[("D5 Reportes y Calificaciones")]
    D6[("D6 Configuración Clave/Valor")]

    TEC & SUP & ADM -->|"Credenciales o IP"| P1
    P1 -->|"Valida rol, IP y bloqueo"| D1
    D1 -->|"Token JWT + permisosEfectivos"| P1

    TEC -->|"Texto crudo de despacho"| P2
    D2 & D4 -->|"Empresas y casillas activas"| P2
    P2 -->|"Guarda Folio, pivote y CadenaTexto"| D3

    TEC -->|"Consulta y actualización"| P3
    D3 -->|"Folios propios del técnico"| P3
    P3 -->|"Actualiza status"| D3

    D3 -->|"Coordenadas domicilio/terminal/técnico"| P4
    D6 -->|"radio_zona_metros"| P4
    P4 -->|"Metros y dictamen de zona"| P3
    P4 -->|"Metros y dictamen de zona"| P5

    D1 & D2 & D3 & D6 -->|"Agregados operativos"| P5
    P5 -->|"Pastel por centro y 4 niveles"| SUP
    P5 -->|"Vista global"| ADM

    SUP & ADM -->|"Calificación y selección de columnas"| P6
    D3 -->|"Datos tabulares"| P6
    P6 -->|"Guarda evaluación"| D5
    P6 -->|"Archivos .xlsx, .pdf y .csv"| SUP

    ADM -->|"Ajustes, empresas y casillas"| P7
    P7 -->|"Actualiza"| D1
    P7 -->|"Actualiza"| D2
    P7 -->|"Actualiza"| D4
    P7 -->|"Actualiza"| D6
```
