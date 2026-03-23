---
title: CASOS DE USO — PHARM USAC.SA

---

# Casos de uso por Microservicio — PHARM USAC.SA


# MS-USERS-TICKETS — Microservicio de Usuarios y Tickets

> **Microservicio unificado** que centraliza la gestión de usuarios, seguridad del sistema y el nuevo sistema de tickets de soporte.

---

## CU1 — Gestión de Usuarios y Seguridad

Este proceso se encarga de la gestión integral de usuarios, incluyendo creación de credenciales, autenticación, autorización, gestión de perfiles y auditoría de actividades.

### **Descripción Detallada**

El proceso incluye:
- Registro de empleados por parte del departamento de TI
- Registro de clientes para compras por mayor
- Autenticación segura mediante JWT/OAuth2
- Confirmación de correo electrónico con token de caducidad
- Gestión de perfiles de usuario
- Control de acceso basado en roles y perfiles
- Recuperación y restablecimiento de contraseña
- Consulta y gestión de usuarios por administradores
- Eliminación lógica de usuarios (inactivación)
- Registro de actividad del usuario (logs)

```plantuml
@startuml
left to right direction


actor "Administrador (TI)" as Admin
actor "Usuario Interno" as UserInt
actor "Cliente" as Cliente

rectangle  {
  usecase "CU1.1 - Registrar Empleado" as CU11
  usecase "CU1.2 - Registrar Cliente" as CU12
  usecase "CU1.3 - Iniciar Sesión" as CU13
  usecase "CU1.4 - Confirmar Correo" as CU14
  usecase "CU1.5 - Cambiar Contraseña Inicial" as CU15
  usecase "CU1.6 - Gestionar Perfil" as CU16
  usecase "CU1.7 - Recuperar Contraseña" as CU17
  usecase "CU1.8 - Consultar Usuarios" as CU18
  usecase "CU1.9 - Inactivar Usuario" as CU19
  usecase "CU1.10 - Reactivar Usuario" as CU110
  usecase "CU1.11 - Consultar Logs de Actividad" as CU111
  usecase "CU1.12 - Validar Roles y Permisos" as CU112

  usecase "CU1.13 - Enviar Correo\n(via ms-notifications)" as UC_Email
  usecase "CU1.14 - Generar Token JWT" as UC_JWT
  usecase "CU1.15 - Validar Token" as UC_ValidateToken
  usecase "CU1.16 - Registrar Actividad" as UC_Log
}

Admin -- CU11
Cliente -- CU12

UserInt -- CU13
Cliente -- CU13

UserInt -- CU14
Cliente -- CU14

UserInt -- CU15
Cliente -- CU15

UserInt -- CU16
Cliente -- CU16

UserInt -- CU17
Cliente -- CU17

Admin -- CU18
Admin -- CU19
Admin -- CU110
Admin -- CU111

CU11 ..> UC_Email : <<include>>
CU11 ..> UC_Log : <<include>>

CU12 ..> UC_Email : <<include>>
CU12 ..> UC_Log : <<include>>

CU13 ..> UC_JWT : <<include>>
CU13 ..> CU112 : <<include>>
CU13 ..> UC_Log : <<include>>

CU14 ..> UC_ValidateToken : <<include>>
CU14 ..> UC_Log : <<include>>

CU15 ..> UC_Log : <<include>>
CU16 ..> UC_Log : <<include>>

CU17 ..> UC_Email : <<include>>
CU17 ..> UC_ValidateToken : <<include>>
CU17 ..> UC_Log : <<include>>

CU19 ..> UC_Log : <<include>>
CU110 ..> UC_Log : <<include>>
@enduml
```

### Actores CU1

- **Administrador (TI)**: Crea usuarios internos, asigna roles, consulta usuarios y gestiona su estado.
- **Usuario Interno**: Empleado con acceso según su rol (Producción, QC, Planificación, Inventario).
- **Cliente**: Usuario externo que se registra para compras por mayor.

---

## CU2 — Sistema de Tickets y Soporte

Este proceso centraliza la gestión de incidencias, consultas y soporte técnico. Permite a usuarios internos y clientes externos reportar problemas y hacer seguimiento de su resolución.

### Descripción Detallada

El proceso incluye:
- Creación de tickets por usuarios internos y clientes
- Clasificación por tipo (Soporte técnico, Pedido, Inventario, Calidad, etc.)
- Asignación de tickets a roles específicos
- Gestión de estados (Abierto, En proceso, Resuelto, Cerrado)
- Registro de historial de cambios
- Notificaciones automáticas al actualizar estado


```plantuml
@startuml
left to right direction

actor "Administrador (TI)" as Admin
actor "Usuario Interno" as UserInt
actor "Cliente" as Cliente

rectangle  {

  usecase "CU2.1 - Crear Ticket" as CU71
  usecase "CU2.2 - Consultar Tickets\nPropios" as CU72
  usecase "CU2.3 - Asignar Ticket\na Responsable" as CU73
  usecase "CU2.4 - Actualizar Estado\nde Ticket" as CU74
  usecase "CU2.5 - Agregar Comentario\na Ticket" as CU75
  usecase "CU2.6 - Cerrar Ticket" as CU76
  usecase "CU2.7 - Consultar Todos\nlos Tickets" as CU77
  usecase "CU2.8 - Filtrar Tickets\npor Criterio" as CU78

  usecase "CU2.9 - Notificar Cambio\nde Estado" as UC_NotifyTicket
  usecase "CU2.10 - Registrar Historial\nde Cambios" as UC_HistTicket
}

UserInt -- CU71
Cliente -- CU71

UserInt -- CU72
Cliente -- CU72

Admin -- CU73
Admin -- CU77
Admin -- CU78

UserInt -- CU74
UserInt -- CU75
UserInt -- CU76

CU71 ..> UC_HistTicket : <<include>>
CU73 ..> UC_NotifyTicket : <<include>>
CU73 ..> UC_HistTicket : <<include>>
CU74 ..> UC_NotifyTicket : <<include>>
CU74 ..> UC_HistTicket : <<include>>
CU76 ..> UC_NotifyTicket : <<include>>
CU76 ..> UC_HistTicket : <<include>>
@enduml
```

### Actores CU2

- **Administrador (TI)**: Gestiona, asigna y supervisa todos los tickets del sistema.
- **Usuario Interno**: Puede crear tickets y dar seguimiento a los propios.
- **Cliente**: Puede crear tickets relacionados con pedidos o soporte general y consultarlos.

---

---

# MS-PRODUCTION — Microservicio de Producción Farmacéutica

---

## CU1 — Gestión de Producción Farmacéutica

Gestión integral de la producción, incluyendo órdenes de producción, creación y seguimiento de lotes, y gestión de fórmulas farmacéuticas.

### **Descripción Detallada**

El proceso incluye:
- Visualización y gestión de órdenes de producción
- Creación, modificación y finalización de lotes
- Gestión de fórmulas farmacéuticas
- Asignación de números de lote con correlativo
- Control de estados de producción
- Registro de actividad del área


```plantuml
@startuml
left to right direction

actor "Supervisor de Producción" as SupProd
actor "Asistente de Planta de Producción" as AstProd
actor "Administrador (TI)" as Admin

rectangle {

  usecase "CU1.1 - Listar Órdenes\nde Producción" as CU21
  usecase "CU1.2 - Iniciar Orden" as CU22
  usecase "CU1.3 - Finalizar Orden" as CU23
  usecase "CU1.4 - Crear Lote" as CU24
  usecase "CU1.5 - Modificar Lote" as CU25
  usecase "CU1.6 - Finalizar Lote" as CU26
  usecase "CU1.7 - Eliminar Lote" as CU27
  usecase "CU1.8 - Crear Fórmula" as CU28
  usecase "CU1.9 - Modificar Fórmula" as CU29
  usecase "CU1.10 - Inactivar Fórmula" as CU210
  usecase "CU1.11 - Consultar Logs\nde Producción" as CU211

  usecase "CU1.12 - Registrar Actividad" as UC_LogProd
}

SupProd -- CU21
SupProd -- CU22
SupProd -- CU23
SupProd -- CU26
SupProd -- CU28
SupProd -- CU29
SupProd -- CU210
Admin -- CU211

AstProd -- CU24
AstProd -- CU25
AstProd -- CU27

CU22 ..> UC_LogProd : <<include>>
CU23 ..> UC_LogProd : <<include>>
CU24 ..> UC_LogProd : <<include>>
CU25 ..> UC_LogProd : <<include>>
CU26 ..> UC_LogProd : <<include>>
CU27 ..> UC_LogProd : <<include>>
CU28 ..> UC_LogProd : <<include>>
CU29 ..> UC_LogProd : <<include>>
CU210 ..> UC_LogProd : <<include>>
@enduml
```

### Actores CU1

- **Administrador (TI)**: Consulta logs del área de producción.
- **Supervisor de Producción**: Gestiona órdenes, finaliza lotes y administra fórmulas.
- **Asistente de Planta de Producción**: Crea y modifica lotes.

---

---

# MS-QUALITY — Microservicio de Control de Calidad

---

## CU1 — Gestión de Control de Calidad

Control de calidad de lotes producidos mediante muestreo, análisis y liberación. Garantiza que solo los lotes aprobados pasen a inventario.

### **Descripción Detallada**

El proceso incluye:
- Muestreo de lotes finalizados
- Asignación de análisis a operadores
- Análisis y documentación de resultados
- Aprobación o rechazo de lotes
- Liberación de lotes para inventario

```plantuml
@startuml
left to right direction


actor "Supervisor de Control de Calidad" as SupQC
actor "Operador de Control de Calidad" as OpQC
actor "Administrador (TI)" as Admin

rectangle  {

  usecase "CU1.1 - Listar Lotes Finalizados" as CU31
  usecase "CU1.2 - Asignar Análisis" as CU32
  usecase "CU1.3 - Realizar Análisis" as CU33
  usecase "CU1.4 - Liberar Lote" as CU34
  usecase "CU1.5 - Consultar Logs de Calidad" as CU35
  usecase "CU1.6 - Aprobar/Rechazar Lote" as UC_Document
  usecase "CU1.7 - Registrar Actividad" as UC_LogQC
}

SupQC -- CU31
SupQC -- CU32
SupQC -- CU34
Admin -- CU35
OpQC -- CU33

CU32 ..> UC_LogQC : <<include>>
CU33 ..> UC_Document : <<include>>
CU33 ..> UC_LogQC : <<include>>
CU34 ..> UC_LogQC : <<include>>
@enduml
```

### Actores CU1

- **Administrador (TI)**: Consulta logs del área de calidad.
- **Supervisor de Control de Calidad**: Asigna análisis y libera lotes aprobados.
- **Operador de Control de Calidad**: Realiza análisis y aprueba/rechaza lotes.

---

---

# MS-PLANNING — Microservicio de Planificación de Producción

---

## CU1 — Gestión de Planificación de Producción

Planificación de la producción mediante creación y gestión de órdenes. Asegura que las necesidades productivas estén programadas y comunicadas al área de producción.

### **Descripción Detallada**

El proceso incluye:
- Creación de órdenes de producción
- Modificación de órdenes creadas
- Envío de órdenes a producción
- Gestión de órdenes caducadas
- Regeneración de órdenes eliminadas

```plantuml
@startuml
left to right direction


actor "Jefe de Planificación" as JefePlan
actor "Asistente de Planificación" as AstPlan
actor "Administrador (TI)" as Admin

rectangle {

  usecase "CU1.1 - Crear Orden\nde Producción" as CU41
  usecase "CU1.2 - Modificar Orden" as CU42
  usecase "CU1.3 - Enviar Orden\na Producción" as CU43
  usecase "CU1.4 - Listar Órdenes\nCaducadas" as CU44
  usecase "CU1.5 - Generar Nueva Orden" as CU45
  usecase "CU1.6 - Eliminar Orden\nCaducada" as CU46
  usecase "CU1.7 - Consultar Logs\nde Planificación" as CU47
  usecase "CU1.8 - Generar Número\nde Orden" as UC_NumOrden
  usecase "CU1.9 - Registrar Actividad" as UC_LogPlan
}

JefePlan -- CU41
JefePlan -- CU42
JefePlan -- CU43
Admin -- CU47
AstPlan -- CU44
AstPlan -- CU45
AstPlan -- CU46

CU41 ..> UC_NumOrden : <<include>>
CU41 ..> UC_LogPlan : <<include>>
CU42 ..> UC_LogPlan : <<include>>
CU43 ..> UC_LogPlan : <<include>>
CU45 ..> UC_NumOrden : <<include>>
CU45 ..> UC_LogPlan : <<include>>
CU46 ..> UC_LogPlan : <<include>>
@enduml
```

### Actores CU1

- **Administrador (TI)**: Consulta logs del área de planificación.
- **Jefe de Planificación**: Crea, modifica y envía órdenes de producción.
- **Asistente de Planificación**: Gestiona órdenes caducadas.

---

---

# MS-INVENTORY-ECOMMERCE — Microservicio de Inventario y E-Commerce

> **Microservicio unificado** que combina la gestión de inventario y distribución con el módulo completo de e-commerce.

---

## CU1 — Gestión de Inventario y Distribución

Gestión del inventario de productos terminados y distribución de pedidos. Control de stock en tiempo real, preparación de pedidos y seguimiento de distribución.

### **Descripción Detallada**

El proceso incluye:
- Traslado de lotes liberados a inventario
- Consulta de stock con alertas de bajo inventario
- Notificación a planificación sobre productos con bajo stock
- Creación y gestión de pedidos de distribución
- Seguimiento de envíos

```plantuml
@startuml
left to right direction

actor "Supervisor de Inventario" as SupInv
actor "Operador de Inventario" as OpInv
actor "Administrador (TI)" as Admin

rectangle "ms-inventory-ecommerce :: CU5 - Inventario y Distribución" {

  usecase "CU1.1 - Listar Lotes Liberados" as CU51
  usecase "CU1.2 - Trasladar Lote\na Inventario" as CU52
  usecase "CU1.3 - Consultar Stock General" as CU53
  usecase "CU1.4 - Notificar Bajo Stock\n(via ms-notifications)" as CU54
  usecase "CU1.5 - Crear Pedido" as CU55
  usecase "CU1.6 - Enviar Pedido" as CU56
  usecase "CU1.7 - Finalizar Pedido" as CU57
  usecase "CU1.8 - Consultar Logs\nde Inventario" as CU58
  usecase "CU1.9 - Actualizar Inventario" as UC_UpdateInv
  usecase "CU1.10 - Registrar Actividad" as UC_LogInv
}

SupInv -- CU51
SupInv -- CU52
SupInv -- CU53
Admin -- CU58
OpInv -- CU55
OpInv -- CU56
OpInv -- CU57

CU53 <.. CU54 : <<extend>>
CU52 ..> UC_UpdateInv : <<include>>
CU52 ..> UC_LogInv : <<include>>
CU54 ..> UC_LogInv : <<include>>
CU55 ..> UC_UpdateInv : <<include>>
CU55 ..> UC_LogInv : <<include>>
CU56 ..> UC_LogInv : <<include>>
CU57 ..> UC_LogInv : <<include>>
@enduml
```

### Actores CU1

- **Administrador (TI)**: Consulta logs del área de inventario.
- **Supervisor de Inventario**: Traslada lotes a inventario y supervisa el stock.
- **Operador de Inventario**: Prepara y envía pedidos.

---

## CU2 — E-Commerce

Módulo de comercio electrónico integrado con inventario. Permite a los clientes navegar el catálogo, gestionar su carrito de compras y realizar pedidos. Los pedidos generados se procesan directamente en el área de inventario.

### Descripción Detallada

El proceso incluye:
- Visualización del catálogo de productos (público, sin login)
- Gestión del carrito de compras (requiere autenticación)
- Proceso de pago mediante pasarela de pago
- Generación automática de pedidos en inventario
- Aplicación de descuentos por volumen
- Consulta de historial de pedidos por el cliente
- Notificaciones automáticas de confirmación y estado de pedido
- Actualización de stock en tiempo real al confirmar compra


```plantuml
@startuml
left to right direction


actor "Cliente" as Cliente
actor "Operador de Inventario" as OpInv

rectangle  {

  usecase "CU2.1 - Consultar\nCatálogo de Productos" as CU81
  usecase "CU2.2 - Agregar Producto\nal Carrito" as CU82
  usecase "CU2.3 - Gestionar\nCarrito de Compras" as CU83
  usecase "CU2.4 - Aplicar Descuento\npor Volumen" as CU84
  usecase "CU2.5 - Procesar Pago\n(Pasarela de Pago)" as CU85
  usecase "CU2.6 - Generar Pedido\nen Inventario" as CU86
  usecase "CU2.7 - Consultar Historial\nde Pedidos" as CU87
  usecase "CU2.8 - Confirmar Pedido" as CU88
  usecase "CU2.9 - Actualizar Stock\nen Tiempo Real" as UC_StockUpdate
}

Cliente -- CU81
Cliente -- CU82
Cliente -- CU83
Cliente -- CU85
Cliente -- CU87

OpInv -- CU86

CU82 ..> CU83 : <<include>>
CU83 ..> CU84 : <<extend>>
CU85 ..> CU86 : <<include>>
CU85 ..> CU88 : <<include>>
CU86 ..> UC_StockUpdate : <<include>>
@enduml
```

### Actores CU2

- **Cliente**: Navega el catálogo, gestiona su carrito, realiza pagos y consulta su historial.
- **Operador de Inventario**: Procesa y gestiona los pedidos generados desde e-commerce.

---

---

# MS-NOTIFICATIONS — Microservicio de Notificaciones

> Microservicio transversal que centraliza el envío de correos electrónicos para todos los eventos del sistema. Los demás microservicios lo invocan vía NATS; nunca expone HTTP directamente.

---

## CU1 — Gestión de Notificaciones

### **Descripción Detallada**

El proceso incluye:
- Envío de correo de credenciales de acceso
- Envío de correo de confirmación de cuenta 
- Envío de correo de recuperación de contraseña
- Envío de confirmación de cambio de contraseña
- Notificación de bajo stock
- Gestión de plantillas de correo
- Notificación Confirmación de Pedido E-Commerce
- Notificación Estado de Ticket

```plantuml
@startuml
left to right direction

actor "Administrador (TI)" as Admin
actor "Usuario Interno / Cliente" as UserClient
actor "Supervisor de Inventario" as SupInv

rectangle "ms-notifications :: CU6 - Notificaciones" {

  usecase "CU1.1 - Enviar Correo de\nCredenciales de Acceso" as CU61
  usecase "CU1.2 - Enviar Correo de\nConfirmación de Cuenta" as CU62
  usecase "CU1.3 - Enviar Correo de\nRecuperación de Contraseña" as CU63
  usecase "CU1.4 - Enviar Confirmación\nde Cambio de Contraseña" as CU64
  usecase "CU1.5 - Notificar Bajo Stock" as CU65
  usecase "CU1.6 - Notificar Estado\nde Ticket" as CU66
  usecase "CU1.7 - Notificar Confirmación\nde Pedido E-Commerce" as CU67
  usecase "CU1.8 - Gestionar Plantillas\nde Correo" as UC_Templates
}

Admin -- CU61
UserClient -- CU62
UserClient -- CU63
UserClient -- CU64
SupInv -- CU65

CU61 ..> UC_Templates : <<include>>
CU62 ..> UC_Templates : <<include>>
CU63 ..> UC_Templates : <<include>>
CU64 ..> UC_Templates : <<include>>
CU65 ..> UC_Templates : <<include>>
CU66 ..> UC_Templates : <<include>>
CU67 ..> UC_Templates : <<include>>
@enduml
```

### Actores CU1

- **Administrador (TI)**: Desencadena el envío de credenciales de acceso a nuevos empleados.
- **Usuario Interno / Cliente**: Desencadenan confirmación de cuenta, recuperación y cambio de contraseña.
- **Supervisor de Inventario**: Desencadena notificaciones de bajo stock.
- **Sistema (eventos internos)**: Desencadena notificaciones de tickets y confirmaciones de e-commerce vía NATS.

---