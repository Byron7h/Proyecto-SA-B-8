# Arquitectura del Sistema

## Descripción general

Este sistema fue diseñado bajo una **arquitectura de microservicios** para separar responsabilidades del dominio farmacéutico, facilitar el mantenimiento y permitir escalabilidad por servicio.

La solución utiliza:

- **API Gateway** como único punto de entrada para el frontend.
- **Microservicios independientes** por dominio de negocio.
- **Comunicación asíncrona con NATS** entre servicios.
- **Base de datos por microservicio** (aislamiento de datos y bajo acoplamiento).
- **Backend en NestJS + TypeScript**.

---

## Diagrama de arquitectura

![Diagrama de Arquitectura del Sistema](imgs/diagrama-arquitectura.png)

---

## Microservicios del sistema

### 1) API Gateway (`backend/apps/api-gateway`)

Es la puerta de entrada del sistema. Recibe las solicitudes HTTP del frontend, aplica validaciones iniciales (por ejemplo autenticación/autorización) y enruta cada operación al microservicio correspondiente mediante transporte interno.

Incluye módulos para:

- Autenticación (`auth`)
- Usuarios (`users`)
- Planificación (`planning`)
- Producción (`production`)

---

### 2) MS Users - Tickets (`backend/apps/ms-users`)

Gestiona la identidad, seguridad y soporte de usuarios internos y externos.

Responsabilidades principales:

- Registro de empleados y clientes.
- Inicio de sesión y validación de credenciales.
- Gestión de perfil de usuario.
- Administración de roles/permisos.
- Registro de actividad (logs de seguridad y auditoría).
- **Gestión de Sistema de Tickets** (Fase II):
  - Creación de tickets por usuarios internos y externos.
  - Clasificación y asignación de tickets.
  - Seguimiento de estados de tickets (Abierto, En proceso, Resuelto, Cerrado).
  - Registro de historial de cambios en tickets.
  - Notificaciones automáticas de cambios de estado.

---

### 3) MS Planning (`backend/apps/ms-planning`)

Gestiona la planificación de producción y el ciclo de vida de órdenes planificadas.

Responsabilidades principales:

- Crear y consultar planificaciones.
- Controlar estados de planificación.
- Ejecutar tareas programadas (cron) asociadas al dominio de planificación.
- Emitir eventos hacia producción para el envío de órdenes.
- Registrar bitácora de acciones de planificación.

---

### 4) MS Production (`backend/apps/ms-production`)

Gestiona la operación de producción farmacéutica.

Responsabilidades principales:

- Gestión de **fórmulas** (creación, actualización y control de estado).
- Gestión de **lotes** (creación, modificación, finalización y trazabilidad).
- Gestión de **órdenes de producción** (inicio, seguimiento y cierre).
- Emisión/recepción de eventos de integración con otros servicios.
- Registro de logs operativos de producción.

---

### 5) MS Quality (`backend/apps/ms-quality`)

Gestiona el control de calidad de lotes y sus resultados analíticos.

Responsabilidades principales:

- Muestreo y análisis de lotes.
- Registro de resultados de control de calidad.
- Gestión de estados de aprobación/rechazo de lotes.
- Trazabilidad y bitácora de acciones del área de calidad.
- Integración por eventos para retroalimentar a otros servicios del flujo productivo.

---

### 6) MS Inventory - E-commerce - Paymets (`backend/apps/ms-inventory`)

Gestiona inventario de productos, pedidos de distribución, módulo de e-commerce y la pasarela de pagos.

Responsabilidades principales:

- Control de existencias y estados de inventario.
- Gestión de pedidos y detalle de pedidos de distribución.
- Procesos programados (cron) para monitoreo de inventario.
- Emisión de eventos para notificaciones (por ejemplo alertas de stock).
- Registro de movimientos y acciones en logs de inventario.
- **Módulo de E-Commerce** (Fase II):
  - Catálogo de productos disponibles.
  - Carrito de compras para clientes registrados.
  - Gestión de órdenes de compra desde e-commerce.
  - Integración automática con sistema de distribución.
  - Actualización de stock en tiempo real.
  - Notificaciones de cambios de estado de pedido.
- **Modulo de pagos** (Fase III):
  - Procesa pagos con Stripe (pasarela de pagos).
  - Crea sesiones de pago para el carrito de compras.
  - Registra el estado de cada transacción (pagado, pendiente, cancelado, reembolsado).
  - Recibe confirmaciones de Stripe para actualizar estados automáticamente.
  - Guarda historial de transacciones en base de datos independiente.

---

### 7) MS Notifications (`backend/apps/ms-notifications`)

Centraliza el envío de notificaciones del sistema para todos los microservicios.

Responsabilidades principales:

- Recepción de eventos de otros microservicios.
- Construcción de mensajes/plantillas de notificación.
- Envío de correos u otros canales definidos por el sistema.
- Soporte a notificaciones funcionales:
  - Autenticación y credenciales.
  - Recuperación de contraseña.
  - Alertas de inventario.
  - Cambios de estado en órdenes de producción.
  - Cambios de estado en pedidos de distribución.
  - Notificaciones de tickets (creación, asignación, cambios de estado).
  - Confirmaciones de compra desde e-commerce.

---