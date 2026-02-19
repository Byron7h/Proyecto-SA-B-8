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
---