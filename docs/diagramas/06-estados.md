# 06 · Diagramas de Estados (UML)

## 6.1 Estatus Operativo del Folio (`folios.status`)

```mermaid
stateDiagram-v2
    [*] --> proceso : Folio capturado desde cadena de texto
    proceso --> finalizado : Trabajo concluido en sitio
    proceso --> no_terminado : Visita con impedimento (ej. cliente ausente)
    no_terminado --> proceso : Reapertura o segunda visita asignada
    no_terminado --> finalizado : Cierre tras seguimiento
    finalizado --> [*]
```

## 6.2 Estado de Acceso y Seguridad del Usuario (`usuarios`)

```mermaid
stateDiagram-v2
    [*] --> activo : Alta por Administrador
    activo --> bloqueado : Supera límite de intentos_fallidos
    bloqueado --> activo : Desbloqueo manual por Administrador
    activo --> inactivo : Casilla Acceso habilitado desmarcada (activo = false)
    inactivo --> activo : Reactivado por Administrador
```

## 6.3 Vínculo de Equipo por Dirección IP (`usuarios.ip`)

```mermaid
stateDiagram-v2
    [*] --> sin_equipo : Usuario técnico o supervisor recién creado
    sin_equipo --> ip_vinculada : Pulsa Registrar este equipo (/acceso-ip/registrar)
    ip_vinculada --> ip_vinculada : Reconocimiento directo al abrir la app
    ip_vinculada --> sin_equipo : Admin ejecuta Liberar equipo
```

## 6.4 Procesamiento de Cadena Técnica (`cadenas_texto.procesado`)

```mermaid
stateDiagram-v2
    [*] --> capturada : Texto recibido en ingesta
    capturada --> procesada : Datos extraídos y vinculados a id_folio
    procesada --> [*]
```

## 6.5 Casillas del Campo de Memoria (`opciones_memoria.activo`)

```mermaid
stateDiagram-v2
    [*] --> visible : Casilla creada por Administrador
    visible --> oculta : Admin pulsa Ocultar (conserva historial en folios previos)
    oculta --> visible : Admin pulsa Mostrar
```
