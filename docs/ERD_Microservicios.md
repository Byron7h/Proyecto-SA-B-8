# ERD de Microservicios

Este documento centraliza los diagramas ERD de los microservicios del sistema PHARM-USAC.

## 1) Microservicio de Usuarios (`ms-users`)

![ERD ms-users](./imgs/pharm_users_db.png)

| Tabla Origen         | Columna      | Tabla Destino | Tipo de Relacion | Explicacion |
| -------------------- | ------------ | ------------- | ---------------- | ----------- |
| `user_roles`         | `user_id`    | `users.id`    | N a 1            | Cada asignacion pertenece a un usuario. |
| `user_roles`         | `role_id`    | `roles.id`    | N a 1            | Cada asignacion pertenece a un rol. |
| `activity_logs`      | `user_id`    | `users.id`    | N a 1            | Cada log de actividad pertenece a un usuario. |
| `verification_tokens`| `user_id`    | `users.id`    | N a 1            | Cada token de verificacion pertenece a un usuario. |

## 2) Microservicio de Produccion (`ms-production`)

> ERD importado desde el diagrama generado a partir del CSV de produccion.

![ERD ms-production](./imgs/production_erd.svg)

| Tabla Origen            | Columna                  | Tabla Destino            | Tipo de Relacion | Explicacion |
| ----------------------- | ------------------------ | ------------------------ | ---------------- | ----------- |
| `production_orders`     | `formula_id`             | `formulas.id`            | N a 1            | Una orden puede referenciar una formula. |
| `batches`               | `production_order_id`    | `production_orders.id`   | N a 1            | Un lote pertenece a una orden de produccion. |
| `batches`               | `formula_id`             | `formulas.id`            | N a 1            | Un lote se produce con una formula. |

## 3) Microservicio de Calidad (`ms-quality`)

![ERD ms-quality](./imgs/pharm_quality_db.png)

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

## 5) Microservicio de Inventario (`ms-inventory`)

![ERD ms-inventory](./imgs/Inventario.svg)

| Tabla Origen            | Columna             | Tabla Destino               | Tipo de Relacion | Explicacion |
| ----------------------- | ------------------- | --------------------------- | ---------------- | ----------- |
| `inventarios`           | `estado_id`         | `estados_inventario.id`     | N a 1            | Un inventario tiene un estado. |
| `pedidos_distribucion`  | `estado_id`         | `estados_pedido.id`         | N a 1            | Un pedido tiene un estado. |
| `detalle_pedido`        | `pedido_id`         | `pedidos_distribucion.id`   | N a 1            | Un pedido contiene multiples detalles. |
| `detalle_pedido`        | `inventario_id`     | `inventarios.id`            | N a 1            | Un detalle referencia un producto del inventario. |
| `logs_inventario`       | `inventario_id`     | `inventarios.id`            | N a 1            | El log puede asociarse a un inventario. |
| `logs_inventario`       | `pedido_id`         | `pedidos_distribucion.id`   | N a 1            | El log puede asociarse a un pedido. |

## Nota de consistencia

- Cada microservicio mantiene su base de datos aislada.
- Las integraciones entre servicios ocurren via NATS, no por llaves foraneas entre bases de microservicios.