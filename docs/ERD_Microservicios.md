## Diagramas entidad relacion de Microservicios:

### ERD Microservicio Usuarios:

---

### ERD Microservicio Produccion:
---
### ERD Microservicio Calidad:
---
### ERD Microservicio Planificacion:

!["Planificacion"](/docs/imgs/Planning.svg)


| Tabla Origen       | Columna            | Tabla Destino       | Tipo de Relación | Explicación                                                                  |
| ------------------ | ------------------ | ------------------- | ---------------- | ----------------------------------------------------------------------------------- |
| Planificaciones    | estado_id          | Estados(id)         | 1 a N            | Una planificación tiene un estado. Un estado puede estar en muchas planificaciones. |
| logs_planificacion | orden_id           | Planificaciones(id) | 1 a N            | Un log pertenece a una planificación. Una planificación puede tener muchos logs.    |
| logs_planificacion | estado_anterior_id | Estados(id)         | 1 a N            | El log guarda el estado anterior de la planificación.                               |
| logs_planificacion | estado_nuevo_id    | Estados(id)         | 1 a N            | El log guarda el nuevo estado después del cambio.                                   |

---
### ERD Microservicio Inventario:

!["Inventario"](/docs/imgs/Inventario.svg)

| Tabla Origen         | Columna            | Tabla Destino            | Tipo de Relación | Explicación                                                           |
| -------------------- | ------------------ | ------------------------ | ---------------- | --------------------------------------------------------------------------- |
| Inventarios          | estado_id          | Estados_Inventario(id)   | 1 a N            | Un inventario tiene un estado. Un estado puede estar en muchos inventarios. |
| Pedidos_Distribucion | estado_id          | Estados_Inventario(id)   | 1 a N            | Un pedido tiene un estado. Un estado puede estar en muchos pedidos.         |
| Detalle_Pedido       | pedido_id          | Pedidos_Distribucion(id) | 1 a N            | Un pedido puede tener muchos detalles (productos).                          |
| Detalle_Pedido       | inventario_id      | Inventarios(id)          | 1 a N            | Un producto del inventario puede aparecer en muchos pedidos.                |
| Logs_Inventario      | inventario_id      | Inventarios(id)          | 1 a N            | Un inventario puede tener varios registros en logs.                         |
| Logs_Inventario      | pedido_id          | Pedidos_Distribucion(id) | 1 a N            | Un pedido puede tener varios registros en logs.                             |
| Logs_Inventario      | estado_anterior_id | Estados_Inventario(id)   | 1 a N            | El log guarda el estado anterior.                                           |
| Logs_Inventario      | estado_nuevo_id    | Estados_Inventario(id)   | 1 a N            | El log guarda el nuevo estado.                                              |


---