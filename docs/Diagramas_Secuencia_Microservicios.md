# Diagramas de Secuencia entre Microservicios

## Actores considerados

### Actores de Gestión Interna
- Jefe de Planificación (`CHIEF_PLANNING`)
- Asistente de Planificación (`ASSISTANT_PLANNING`)
- Supervisor de Producción (`SUPERVISOR_PRODUCTION`)
- Asistente de Planta de Producción (`ASSISTANT_PRODUCTION`)
- Supervisor de Control de Calidad (`SUPERVISOR_QC`)
- Operador de Control de Calidad (`OPERATOR_QC`)
- Supervisor de Inventario (`SUPERVISOR_INVENTORY`)
- Operador de Inventario (`OPERATOR_INVENTORY`)
- Administrador / Mesa de Servicio (`ADMIN` / `SERVICE_DESK`)

### Actores de E-Commerce (Fase II)
- Cliente Externo / Comprador (`CLIENT`)

### Actores de Sistema de Tickets (Fase II)
- Cualquier usuario interno o externo (puede reportar con su rol)
- Administrador o Mesa de Servicio (`ADMIN` / `SERVICE_DESK`) - para asignar y resolver tickets

## Glosario de actores (abreviaturas usadas en diagramas)

### Actores de Gestión Interna

| Abreviatura | Actor | Rol técnico |
|---|---|---|
| JP | Jefe de Planificación | `CHIEF_PLANNING` |
| AP | Asistente de Planificación / Asistente de Planta de Producción (según diagrama) | `ASSISTANT_PLANNING` / `ASSISTANT_PRODUCTION` |
| SP | Supervisor de Producción | `SUPERVISOR_PRODUCTION` |
| SQC | Supervisor de Control de Calidad | `SUPERVISOR_QC` |
| OQC | Operador de Control de Calidad | `OPERATOR_QC` |
| SI | Supervisor de Inventario | `SUPERVISOR_INVENTORY` |
| OI | Operador de Inventario | `OPERATOR_INVENTORY` |
| ADM | Administrador / Mesa de Servicio | `ADMIN` / `SERVICE_DESK` |

### Actores de E-Commerce (Fase II)

| Abreviatura | Actor | Rol técnico |
|---|---|---|
| CLI | Cliente Externo | `CLIENT` |

### Actores de Sistema de Tickets (Fase II)

| Abreviatura | Actor | Rol técnico |
|---|---|---|
| USR | Usuario (cualquier rol interno/externo) | Cualquier rol registrado (`CHIEF_PLANNING`, `CLIENT`, `ADMIN`, etc.) |
| ADM | Administrador / Mesa de Servicio (agente de soporte) | `ADMIN` / `SERVICE_DESK` |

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

---

# Nuevos Diagramas Fase II: E-Commerce y Sistema de Tickets

## 10) E-Commerce - Navegación de Catálogo

```mermaid
sequenceDiagram
    autonumber
    actor CLI as Cliente
    participant SYS as Sistema (E-Commerce)

    CLI->>SYS: Acceder a catálogo de productos
    SYS-->>CLI: Mostrar lista completa con detalles de productos (nombre, precio, stock, tipo, etc.)
```

## 11) E-Commerce - Gestión de Carrito

```mermaid
sequenceDiagram
    autonumber
    actor CLI as Cliente
    participant SYS as Sistema (E-Commerce)
    participant INV as Sistema (Inventario)

    CLI->>SYS: Iniciar sesión
    SYS-->>CLI: Sesión activa

    CLI->>SYS: Agregar producto a carrito (cantidad)
    SYS->>INV: Verificar disponibilidad de stock
    INV-->>SYS: Stock disponible confirmado
    SYS-->>CLI: Producto agregado al carrito

    opt Ajustes del carrito
        CLI->>SYS: Modificar cantidad o eliminar producto
        SYS-->>CLI: Carrito actualizado
    end

    CLI->>SYS: Ver resumen del carrito
    SYS-->>CLI: Total a pagar con detalles de productos
```

## 12) E-Commerce - Proceso de Compra y Generación de Pedido

```mermaid
sequenceDiagram
    autonumber
    actor CLI as Cliente
    participant SYS as Sistema (E-Commerce)
    participant INV as Sistema (Inventario)
    participant NOT as Sistema (Notificaciones)

    CLI->>SYS: Proceder al pago
    SYS-->>CLI: Mostrar formulario de envío y método de pago

    CLI->>SYS: Confirmar compra (completar información de entrega)
    SYS->>INV: Crear orden de pedido de distribución
    INV->>INV: Reservar stock y crear detalle de pedido
    INV-->>SYS: Pedido creado (estado "Creado")

    SYS-->>CLI: Confirmación de compra y referencia del pedido
    SYS->>NOT: Enviar notificación de compra realizada
    NOT-->>CLI: Email de confirmación de pedido

    NOTE over INV: Pedido queda disponible para que el operador de inventario lo procese
```

## 13) E-Commerce - Gestión de Estados de Pedido (Operador de Inventario)

```mermaid
sequenceDiagram
    autonumber
    actor OI as Operador de Inventario
    participant SYS as Sistema (Inventario)
    participant NOT as Sistema (Notificaciones)

    OI->>SYS: Obtener lista de pedidos pendientes
    SYS-->>OI: Mostrar pedidos en estado "Pendiente"

    OI->>SYS: Marcar pedido como "En Tránsito" (inicia envío)
    SYS-->>OI: Pedido actualizado
    SYS->>NOT: Enviar notificación de cambio de estado
    NOTE over NOT: Email al cliente: "Tu pedido está en camino"

    OI->>SYS: Marcar pedido como "Finalizado" (entregado)
    SYS-->>OI: Pedido finalizado
    SYS->>NOT: Enviar notificación de llegada
    NOTE over NOT: Email al cliente: "Tu pedido ha sido entregado"
```

## 14) Sistema de Tickets - Crear Ticket (Usuario Interno o Externo)

```mermaid
sequenceDiagram
    autonumber
    actor USR as Usuario
    participant SYS as Sistema (Tickets)
    participant NOT as Sistema (Notificaciones)

    USR->>SYS: Crear nuevo ticket (título, descripción, tipo)
    SYS-->>USR: Ticket creado (estado "Abierto", ID asignado)

    SYS->>NOT: Enviar notificación de ticket creado
    NOTE over NOT: Notificación a requester y administradores

    NOT-->>USR: Email: "Tu ticket ha sido creado - ID: XXXXX"
```

## 15) Sistema de Tickets - Asignar y Procesar Ticket

```mermaid
sequenceDiagram
    autonumber
    actor ADM as Administrador / Mesa de Servicio
    actor USR as Usuario Requester
    participant SYS as Sistema (Tickets)
    participant NOT as Sistema (Notificaciones)

    ADM->>SYS: Ver lista de tickets pendientes
    SYS-->>ADM: Tickets en estado "Abierto"

    ADM->>SYS: Asignar ticket a agente/supervisor
    SYS-->>ADM: Asignación registrada (estado cambia a "En proceso")

    SYS->>NOT: Enviar notificación de asignación
    NOT-->>ADM: Email: "Ticket asignado a: [Nombre]"

    ADM->>SYS: Registrar comentario/progreso en ticket
    SYS->>NOT: Enviar notificación de actualización
    NOT-->>USR: Email: "Tu ticket ha sido actualizado"
```

## 16) Sistema de Tickets - Resolver y Cerrar Ticket

```mermaid
sequenceDiagram
    autonumber
    actor ADM as Administrador / Mesa de Servicio
    actor USR as Usuario Requester
    participant SYS as Sistema (Tickets)
    participant NOT as Sistema (Notificaciones)

    ADM->>SYS: Cambiar estado de ticket a "Resuelto" (agregar solución/comentario)
    SYS-->>ADM: Estado actualizado
    SYS->>NOT: Enviar notificación de resolución
    NOT-->>USR: Email: "Tu ticket ha sido resuelto"

    ADM->>SYS: Cerrar ticket
    SYS-->>ADM: Ticket cerrado (estado "Cerrado")
    SYS->>NOT: Enviar notificación de cierre
    NOT-->>USR: Email: "Tu ticket ha sido cerrado"

    NOTE over SYS: Ticket archivado para auditoría
```

## 17) Sistema de Tickets - Historial y Auditoría

```mermaid
sequenceDiagram
    autonumber
    actor ADM as Administrador / Mesa de Servicio
    participant SYS as Sistema (Tickets)

    ADM->>SYS: Consultar historial de ticket
    SYS-->>ADM: Mostrar:
    NOTE over SYS: - Cambios de estado (quién, cuándo)
    NOTE over SYS: - Comentarios de todos los usuarios
    NOTE over SYS: - Asignaciones y reasignaciones
    NOTE over SYS: - Acciones realizadas

    ADM->>SYS: Filtrar/buscar tickets
    SYS-->>ADM: Tickets por estado, tipo, fecha, usuario, etc.
```

---