# 05 · Diagramas de Actividades (UML)

## 5.1 Flujo de Autenticación Dual (Acceso por IP vs. Credenciales vs. Demo)

```mermaid
flowchart TD
    I(["Inicio"]) --> A["Usuario abre dipag-ui"]
    A --> B{"¿Modo Demo 1-clic seleccionado?"}
    B -->|"Sí"| B1["POST /login-demo emite JWT restringido por SinDemoGuard"] --> Z(["Sesión Activa"])
    B -->|"No"| C{"¿Rol Administrador?"}
    C -->|"Sí"| D["Ingresa usuario y contraseña"]
    D --> E{"¿Cuenta bloqueada?"}
    E -->|"Sí"| E1["Rechaza acceso hasta desbloqueo por otro Admin"] --> F(["Fin"])
    E -->|"No"| G{"¿Hash bcrypt válido?"}
    G -->|"No"| G1["Incrementa intentos_fallidos"] --> D
    G -->|"Sí"| G2["Reinicia intentos_fallidos y emite JWT Admin"] --> Z
    C -->|"No (Técnico o Supervisor)"| H{"¿ACCESO_POR_IP activo?"}
    H -->|"No"| H1["Solicita credenciales y valida usuario"] --> Z
    H -->|"Sí"| J{"¿IP del equipo ya registrada?"}
    J -->|"Sí"| J1["Muestra saludo del propietario y entra con un clic"] --> Z
    J -->|"No"| K["Captura Nombre + Expediente y registra IP del equipo"] --> Z
```

## 5.2 Captura Asistida de Folio desde Cadena Técnica

```mermaid
flowchart TD
    I(["Inicio"]) --> A["Técnico abre módulo Captura"]
    A --> B["Pega cadena de texto de despacho"]
    B --> C["Pulsa Extraer datos (TextoProcessorService)"]
    C --> D{"¿Extracción completa sin advertencias?"}
    D -->|"Con advertencias"| D1["Muestra sugerencias y campos faltantes resaltados"] --> E
    D -->|"Completa"| E["Prellena folio, teléfono, centro, problema y 3 ubicaciones"]
    E --> F["Técnico selecciona Empresa del catálogo"]
    F --> G["Marca casillas activas en Campo de Memoria"]
    G --> H["Concatena/vincula opciones de memoria seleccionadas"]
    H --> J["Guarda Folio en estado proceso + CadenaTexto original"]
    J --> K(["Fin"])
```

## 5.3 Algoritmo de Calificación Geoespacial (Fórmula de Haversine)

```mermaid
flowchart TD
    I(["Inicio de Evaluación"]) --> A["Leer ubicacion_domicilio/terminal y ubicacion_tecnico del folio"]
    A --> B["Validar formato decimal lat, lng con expresión regular anclada"]
    B --> C{"¿Ambas son coordenadas GPS válidas?"}
    C -->|"No (ej. dirección en texto)"| C1["Dictamen: Sin coordenadas"] --> Z(["Fin"])
    C -->|"Sí"| D["Calcular distancia esférica en metros con fórmula de Haversine"]
    D --> E["Consultar radio_zona_metros en tabla configuracion (default 200 m)"]
    E --> F{"¿Distancia > radio_zona_metros?"}
    F -->|"No (<= radio)"| G["Dictamen: Dentro de zona"] --> Z
    F -->|"Sí (> radio)"| H["Dictamen: Técnico fuera de zona, uso de app de geolocalización"] --> Z
```

## 5.4 Auditoría Jerárquica de 4 Niveles y Exportación

```mermaid
flowchart TD
    I(["Inicio"]) --> A["Supervisor o Admin elige periodo: Hoy o Todo"]
    A --> B["Nivel 1: Resumen de folios agrupados por Centro de Trabajo"]
    B --> C["Nivel 2: Desglose de Empresas dentro del Centro elegido"]
    C --> D["Nivel 3: Desempeño por Técnico dentro de la Empresa"]
    D --> E["Nivel 4: Detalle de folios con coordenadas, metros y alerta de zona"]
    E --> F{"¿Desea calificar o exportar?"}
    F -->|"Calificar"| G["Registra calificación y observaciones en tabla reportes"] --> H(["Fin"])
    F -->|"Exportar"| J["Selecciona columnas visibles en Reporte General"]
    J --> K["Descarga Excel (.xlsx), PDF, CSV o copia al portapapeles"] --> H
```
