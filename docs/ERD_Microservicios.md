# ERD de Microservicios

Este documento centraliza los diagramas ERD de los microservicios del sistema PHARM-USAC.

## 1) Microservicio de Usuarios (`ms-users` / `ms-users-tickets`)

![ERD ms-users](./imgs/db-users-f2.svg)

### Tablas de Gestión de Usuarios

| Tabla Origen         | Columna      | Tabla Destino | Tipo de Relacion | Explicacion |
| -------------------- | ------------ | ------------- | ---------------- | ----------- |
| `user_roles`         | `user_id`    | `users.id`    | N a 1            | Cada asignacion pertenece a un usuario. |
| `user_roles`         | `role_id`    | `roles.id`    | N a 1            | Cada asignacion pertenece a un rol. |
| `activity_logs`      | `user_id`    | `users.id`    | N a 1            | Cada log de actividad pertenece a un usuario. |
| `verification_tokens`| `user_id`    | `users.id`    | N a 1            | Cada token de verificacion pertenece a un usuario. |

### Tablas de Sistema de Tickets (Fase II)

| Tabla Origen              | Columna                  | Tabla Destino                   | Tipo de Relacion | Explicacion |
| ------------------------- | ------------------------ | ------------------------------- | ---------------- | ----------- |
| `tickets`                 | `user_id`                | `users.id`                      | N a 1            | Cada ticket es creado por un usuario. |
| `tickets`                 | `assigned_to`            | `users.id`                      | N a 1            | Cada ticket puede ser asignado a un usuario. |
| `tickets`                 | `incident_type_id`       | `ticket_incident_types.id`      | N a 1            | Cada ticket tiene un tipo de incidencia. |
| `ticket_comments`         | `ticket_id`              | `tickets.id`                    | N a 1            | Cada comentario pertenece a un ticket. |
| `ticket_comments`         | `user_id`                | `users.id`                      | N a 1            | Cada comentario es hecho por un usuario. |
| `ticket_history`          | `ticket_id`              | `tickets.id`                    | N a 1            | Cada registro histórico pertenece a un ticket. |
| `ticket_history`          | `changed_by`             | `users.id`                      | N a 1            | Cada cambio es registrado por un usuario. |

## 2) Microservicio de Produccion (`ms-production`)

![ERD ms-production](./imgs/production_erd.svg)

| Tabla Origen            | Columna                  | Tabla Destino            | Tipo de Relacion | Explicacion |
| ----------------------- | ------------------------ | ------------------------ | ---------------- | ----------- |
| `production_orders`     | `formula_id`             | `formulas.id`            | N a 1            | Una orden puede referenciar una formula. |
| `batches`               | `production_order_id`    | `production_orders.id`   | N a 1            | Un lote pertenece a una orden de produccion. |
| `batches`               | `formula_id`             | `formulas.id`            | N a 1            | Un lote se produce con una formula. |

## 3) Microservicio de Calidad (`ms-quality`)

![ERD ms-quality](./imgs/quality-db.svg)

| Tabla Origen            | Columna                | Tabla Destino           | Tipo de Relacion | Explicacion |
| ----------------------- | ---------------------- | ----------------------- | ---------------- | ----------- |
| `quality_analyses`      | `batch_reference_id`   | `batch_references.id`   | N a 1            | Cada analisis pertenece a un lote referenciado. |
| `quality_activity_logs` | `batch_reference_id`   | `batch_references.id`   | N a 1            | Cada log de calidad pertenece a un lote referenciado. |

## 4) Microservicio de Planificacion (`ms-planning`)

![ERD ms-planning](./imgs/Planning.svg)

| Tabla Origen            | Columna             | Tabla Destino            | Tipo de Relacion | Explicacion |
| ----------------------- | ------------------- | ------------------------ | ---------------- | ----------- |
| `planificaciones`       | `estado_id`         | `estados.id`             | N a 1            | Una planificacion tiene un estado. |
| `logs_planificacion`    | `orden_id`          | `planificaciones.id`     | N a 1            | Un log pertenece a una planificacion. |
| `logs_planificacion`    | `estado_anterior_id`| `estados.id`             | N a 1            | El log guarda el estado anterior. |
| `logs_planificacion`    | `estado_nuevo_id`   | `estados.id`             | N a 1            | El log guarda el estado nuevo. |

## 5) Microservicio de Inventario (`ms-inventory` / `ms-inventory-ecommerce`)

![ERD ms-planning](./imgs/db-inventory-f2.svg)

### Tablas de Gestión de Inventario y Distribución

| Tabla Origen            | Columna             | Tabla Destino               | Tipo de Relacion | Explicacion |
| ----------------------- | ------------------- | --------------------------- | ---------------- | ----------- |
| `inventarios`           | `estado_id`         | `estados_inventario.id`     | N a 1            | Un inventario tiene un estado. |
| `pedidos_distribucion`  | `estado_id`         | `estados_pedido.id`         | N a 1            | Un pedido tiene un estado. |
| `detalle_pedido`        | `pedido_id`         | `pedidos_distribucion.id`   | N a 1            | Un pedido contiene multiples detalles. |
| `detalle_pedido`        | `inventario_id`     | `inventarios.id`            | N a 1            | Un detalle referencia un producto del inventario. |
| `logs_inventario`       | `inventario_id`     | `inventarios.id`            | N a 1            | El log puede asociarse a un inventario. |
| `logs_inventario`       | `pedido_id`         | `pedidos_distribucion.id`   | N a 1            | El log puede asociarse a un pedido. |

### Tablas de E-Commerce (Fase II)

| Tabla Origen            | Columna             | Tabla Destino               | Tipo de Relacion | Explicacion |
| ----------------------- | ------------------- | --------------------------- | ---------------- | ----------- |
| `carrito_ecommerce`     | `user_id`           | `users.id` (ms-users)       | N a 1            | Cada carrito pertenece a un usuario cliente. |
| `carrito_items`         | `carrito_id`        | `carrito_ecommerce.id`      | N a 1            | Cada item pertenece a un carrito. |
| `carrito_items`         | `producto_id`       | `inventarios.id`            | N a 1            | Cada item referencia un producto del inventario. |
| `catalogo_productos`    | `inventario_id`     | `inventarios.id`            | N a 1            | Cada producto del catálogo referencia al inventario. |



### Tablas de Payments (Fase III)

| Tabla Origen       | Columna      | Tabla Destino  | Tipo de Relación | Explicación                                      |
| ------------------ | ------------ | -------------- | ---------------- | ------------------------------------------------ |
| `payment_events`   | `payment_id` | `payments.id`  | N a 1            | Cada evento de pago pertenece a un pago.         |

![ERD Paymets](./imgs/paymets.PNG)


## Nota de consistencia

- Cada microservicio mantiene su base de datos aislada.
- Las integraciones entre servicios ocurren via NATS, no por llaves foraneas entre bases de microservicios.