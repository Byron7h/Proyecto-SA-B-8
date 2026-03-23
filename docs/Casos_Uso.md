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


!["CU1"](/docs/imgs/cu1.png)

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

!["CU2"](/docs/imgs/cu2.png)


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

!["cu3"](/docs/imgs/cu3.PNG)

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


!["cu4"](/docs/imgs/cu4.PNG)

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


!["cu5"](/docs/imgs/cu5.PNG)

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

!["cu6"](/docs/imgs/cu6.PNG)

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


!["cu7"](/docs/imgs/cu7.PNG)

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


!["cu8"](/docs/imgs/cu8.PNG)

### Actores CU1

- **Administrador (TI)**: Desencadena el envío de credenciales de acceso a nuevos empleados.
- **Usuario Interno / Cliente**: Desencadenan confirmación de cuenta, recuperación y cambio de contraseña.
- **Supervisor de Inventario**: Desencadena notificaciones de bajo stock.
- **Sistema (eventos internos)**: Desencadena notificaciones de tickets y confirmaciones de e-commerce vía NATS.

---