# Diagramas de Secuencia entre Microservicios

## Actores considerados

- Jefe de Planificación (`CHIEF_PLANNING`)
- Asistente de Planificación (`ASSISTANT_PLANNING`)
- Supervisor de Producción (`SUPERVISOR_PRODUCTION`)
- Asistente de Planta de Producción (`ASSISTANT_PRODUCTION`)
- Supervisor de Control de Calidad (`SUPERVISOR_QC`)
- Operador de Control de Calidad (`OPERATOR_QC`)
- Supervisor de Inventario (`SUPERVISOR_INVENTORY`)
- Operador de Inventario (`OPERATOR_INVENTORY`)

## Glosario de actores (abreviaturas usadas en diagramas)

| Abreviatura | Actor | Rol técnico |
|---|---|---|
| JP | Jefe de Planificación | `CHIEF_PLANNING` |
| AP | Asistente de Planificación / Asistente de Planta de Producción (según diagrama) | `ASSISTANT_PLANNING` / `ASSISTANT_PRODUCTION` |
| SP | Supervisor de Producción | `SUPERVISOR_PRODUCTION` |
| SQC | Supervisor de Control de Calidad | `SUPERVISOR_QC` |
| OQC | Operador de Control de Calidad | `OPERATOR_QC` |
| SI | Supervisor de Inventario | `SUPERVISOR_INVENTORY` |
| OI | Operador de Inventario | `OPERATOR_INVENTORY` |

## 1) Planificación - Crear, Modificar y Enviar Orden a Producción

```mermaid
sequenceDiagram
    autonumber
    actor JP as Jefe de Planificación
    participant SYS as Sistema
    actor SP as Supervisor de Producción

    JP->>SYS: Crear orden (producto, cantidad, fecha de vencimiento)
    SYS-->>JP: Orden creada (estado "Creada")

    opt Ajustes antes de enviar
        JP->>SYS: Modificar orden
        SYS-->>JP: Orden actualizada
    end

    JP->>SYS: Enviar a producción
    SYS-->>JP: Confirmación de envío
    SYS-->>SP: Orden disponible en "Para producir"
```

## 2) Planificación - Gestión de Órdenes Caducadas

```mermaid
sequenceDiagram
    autonumber
    actor AP as Asistente de Planificación
    participant SYS as Sistema

    AP->>SYS: Consultar órdenes caducadas
    SYS-->>AP: Lista de órdenes caducadas

    alt Regenerar orden
        AP->>SYS: Generar nueva orden desde caducada
        SYS-->>AP: Nueva orden activa (con nueva fecha)
    else Eliminar caducada
        AP->>SYS: Eliminar orden caducada
        SYS-->>AP: Orden marcada/eliminada según regla vigente
    end
```

## 3) Producción - Flujo de Orden y Lote (actor principal + actor operativo)

```mermaid
sequenceDiagram
    autonumber
    actor SP as Supervisor de Producción
    actor AP as Asistente de Planta de Producción
    actor SQC as Supervisor de Control de Calidad
    participant SYS as Sistema

    SP->>SYS: Iniciar orden (estado "Para producir")
    SYS-->>SP: Orden pasa a "Produciendo"

    AP->>SYS: Crear lote para la orden (producto, fecha, cantidad, tipo, fórmula activa)
    SYS-->>AP: Lote creado (estado "Creado") y ligado a la orden

    opt Correcciones del lote
        AP->>SYS: Editar lote
        SYS-->>AP: Lote actualizado (estado "Modificado")
    end

    SP->>SYS: Finalizar lote
    SYS-->>SP: Lote en estado "Finalizado" y enviado a calidad
    SYS-->>SQC: Lote pendiente de asignación de análisis
```

## 4) Producción - Gestión de Fórmulas

```mermaid
sequenceDiagram
    autonumber
    actor SP as Supervisor de Producción
    participant SYS as Sistema

    SP->>SYS: Crear fórmula
    SYS-->>SP: Fórmula activa disponible

    opt Ajustes
        SP->>SYS: Editar fórmula
        SYS-->>SP: Fórmula actualizada
    end

    opt Inactivación
        SP->>SYS: Inactivar fórmula
        SYS-->>SP: Fórmula fuera de selección para nuevos lotes
    end
```

## 5) Calidad - Asignar, Analizar y Decidir (Aprobar o Rechazar)

```mermaid
sequenceDiagram
    autonumber
    actor SQC as Supervisor de Control de Calidad
    actor OQC as Operador de Control de Calidad
    actor SI as Supervisor de Inventario
    actor SP as Supervisor de Producción
    actor AP as Asistente de Planta de Producción
    participant SYS as Sistema

    SQC->>SYS: Asignar análisis de lote finalizado a operador
    SYS-->>SQC: Asignación registrada
    SYS-->>OQC: Lote pendiente de análisis

    OQC->>SYS: Registrar análisis (tipo, resultados, decisión)

    alt Lote aprobado
        SYS-->>OQC: Estado lote = "Aprobado"
        SYS-->>SQC: Lote listo para liberar
        SYS-->>SP: Orden habilitada para finalizarse (lote aprobado)
        SYS-->>SI: Queda en espera de liberación desde calidad
    else Lote rechazado
        SYS-->>OQC: Estado lote = "Rechazado"
        SYS-->>SQC: Requiere nuevo ciclo en producción
        SYS-->>SP: Orden vuelve a "Para producir"
        SYS-->>AP: Preparar nuevo intento de lote tras reinicio
    end
```

## 6) Calidad - Liberar lote aprobado a Inventario

```mermaid
sequenceDiagram
    autonumber
    actor SQC as Supervisor de Control de Calidad
    actor SI as Supervisor de Inventario
    participant SYS as Sistema

    SQC->>SYS: Liberar lote aprobado
    SYS-->>SQC: Liberación confirmada
    SYS-->>SI: Lote disponible en "Stock por lote"
```

## 7) Inventario - Traslado a Inventario General

```mermaid
sequenceDiagram
    autonumber
    actor SI as Supervisor de Inventario
    participant SYS as Sistema

    SI->>SYS: Trasladar lote desde "Stock por lote"
    SYS-->>SI: Traslado exitoso
    SYS-->>SI: Stock actualizado en "Inventario general"
```

## 8) Inventario - Crear y Despachar Pedido

```mermaid
sequenceDiagram
    autonumber
    actor OI as Operador de Inventario
    participant SYS as Sistema

    OI->>SYS: Crear pedido de distribución
    SYS-->>OI: Pedido creado

    OI->>SYS: Enviar pedido
    SYS-->>OI: Pedido en tránsito/enviado

    OI->>SYS: Finalizar pedido
    SYS-->>OI: Pedido entregado/finalizado
```

## 9) Flujo Integral Producción-Calidad (con alternativa de rechazo)

```mermaid
sequenceDiagram
    autonumber
    actor SP as Supervisor de Producción
    actor AP as Asistente de Planta
    actor SQC as Supervisor de Control de Calidad
    actor OQC as Operador de Control de Calidad
    participant SYS as Sistema

    SP->>SYS: Iniciar orden
    AP->>SYS: Crear lote
    SP->>SYS: Finalizar lote
    SQC->>SYS: Asignar análisis
    OQC->>SYS: Analizar lote

    alt Resultado = Aprobado
        SQC->>SYS: Liberar lote
        SYS-->>SP: Orden puede finalizarse con lote aprobado
    else Resultado = Rechazado
        SYS-->>SP: Orden vuelve a "Para producir"
        SP->>SYS: Iniciar orden nuevamente
        AP->>SYS: Crear nuevo lote (nuevo intento)
    end
```