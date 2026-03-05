# Requerimientos Funcionales (RF) — PHARM-USAC.SA

Cada requerimiento se identifica con el código **RF-X-Y-Z**, donde:
- **X** = número del caso de uso (CU)
- **Y** = número del subcaso de uso
- **Z** = número secuencial del requerimiento

---

## CU1 — Gestión de Usuarios y Seguridad

### CU1.1 — Registrar Empleado

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-1-1 | El sistema debe permitir al Administrador TI crear credenciales para nuevos empleados. | Administrador TI |
| RF-1-1-2 | El sistema debe solicitar los datos obligatorios: Nombre, Apellidos, DPI, Correo electrónico, Teléfono, Dirección y Rol. | Administrador TI |
| RF-1-1-3 | El sistema debe generar automáticamente el username a partir del nombre completo del empleado. | Sistema |
| RF-1-1-4 | El sistema debe generar automáticamente una contraseña aleatoria segura. | Sistema |
| RF-1-1-5 | El sistema debe enviar un correo electrónico con las credenciales generadas al nuevo empleado. | Sistema |
| RF-1-1-6 | El sistema debe enviar un correo de confirmación con token de caducidad de 1 minuto. | Sistema |
| RF-1-1-7 | El sistema debe crear el usuario con estado "Pendiente de Confirmación"; no podrá acceder hasta confirmar el correo y cambiar la contraseña. | Sistema |
| RF-1-1-8 | El sistema debe registrar la actividad de creación de usuario en los logs . | Sistema |

---

### CU1.2 — Registrar Cliente

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-2-1 | El sistema debe permitir el auto-registro de clientes externos que deseen comprar productos por mayor. | Cliente |
| RF-1-2-2 | El sistema debe solicitar: Nombre de empresa/persona, NIT, Dirección, Correo electrónico, Username (elegido por el cliente) y Número de teléfono. | Cliente |
| RF-1-2-3 | El sistema debe validar que el correo electrónico no esté previamente registrado. | Sistema |
| RF-1-2-4 | El sistema debe registrar la actividad de registro de cliente en los logs. | Sistema |

---

### CU1.3 — Iniciar Sesión

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-3-1 | El sistema debe autenticar usuarios mediante username/correo electrónico y contraseña. | Usuario Interno, Cliente |
| RF-1-3-2 | El sistema debe validar que el usuario esté confirmado y en estado activo antes de permitir el acceso. | Sistema |
| RF-1-3-3 | El sistema debe generar un token JWT con la información del rol del usuario al autenticar. | Sistema |
| RF-1-3-4 | El sistema debe redirigir al usuario al área correspondiente según su rol después del inicio de sesión. | Sistema |
| RF-1-3-5 | El sistema debe registrar el acceso en los logs de actividad. | Sistema |

---

### CU1.4 — Confirmar Correo

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-4-1 | El sistema debe permitir al usuario confirmar su cuenta mediante el enlace enviado por correo electrónico. | Usuario Interno, Cliente |
| RF-1-4-2 | El sistema debe validar que el token de confirmación sea válido y no haya caducado (caducidad: 1 minuto). | Sistema |
| RF-1-4-3 | El sistema debe cambiar el estado del usuario a "Activo" tras la confirmación exitosa. | Sistema |
| RF-1-4-4 | El sistema debe registrar la confirmación en los logs de actividad. | Sistema |

---

### CU1.5 — Cambiar Contraseña Inicial

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-5-1 | El sistema debe obligar al usuario a cambiar la contraseña generada automáticamente en su primer acceso. | Usuario Interno |
| RF-1-5-2 | El sistema debe validar que la nueva contraseña cumpla con los criterios mínimos de seguridad. | Sistema |
| RF-1-5-3 | El sistema debe registrar el cambio de contraseña en los logs de actividad. | Sistema |

---

### CU1.6 — Gestionar Perfil

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-6-1 | El sistema debe permitir a cada usuario consultar su información personal. | Usuario Interno, Cliente |
| RF-1-6-2 | El sistema debe permitir a los usuarios internos modificar únicamente: Correo electrónico, Teléfono y Dirección. | Usuario Interno |
| RF-1-6-3 | El sistema debe permitir a los clientes modificar: NIT, Dirección, Correo electrónico, Username y Número de teléfono. | Cliente |
| RF-1-6-4 | El sistema debe registrar cada modificación de perfil en los logs de actividad. | Sistema |

---

### CU1.7 — Recuperar Contraseña

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-7-1 | El sistema debe ofrecer la opción "¿Olvidaste tu contraseña?" en la pantalla de inicio de sesión. | Usuario Interno, Cliente |
| RF-1-7-2 | El sistema debe solicitar el correo electrónico registrado y verificar su existencia en la base de datos. | Sistema |
| RF-1-7-3 | El sistema debe generar un token JWT único de recuperación con caducidad de 2 minutos. | Sistema |
| RF-1-7-4 | El sistema debe enviar un correo con el enlace de restablecimiento que incluye el token de recuperación. | Sistema |
| RF-1-7-5 | El sistema debe permitir al usuario ingresar y confirmar una nueva contraseña al acceder al enlace. | Usuario Interno, Cliente |
| RF-1-7-6 | El sistema debe validar que el token de recuperación sea válido y no haya expirado. | Sistema |
| RF-1-7-7 | El sistema debe enviar un correo de confirmación indicando que la contraseña fue modificada exitosamente. | Sistema |
| RF-1-7-8 | El sistema debe registrar el restablecimiento de contraseña en los logs de actividad. | Sistema |

---

### CU1.8 — Consultar Usuarios

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-8-1 | El sistema debe permitir al Administrador TI listar todos los usuarios registrados. | Administrador TI |
| RF-1-8-2 | El sistema debe permitir filtrar la lista de usuarios por: Estado (Activo/Inactivo), Rol, Nombre y Correo electrónico. | Administrador TI |
| RF-1-8-3 | El sistema debe permitir exportar la lista de usuarios en formato CSV o PDF. | Administrador TI |

---

### CU1.9 — Inactivar Usuario

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-9-1 | El sistema debe permitir al Administrador TI inactivar usuarios; el registro no se elimina físicamente de la base de datos. | Administrador TI |
| RF-1-9-2 | El sistema debe cambiar el estado del usuario a "Inactivo" al desactivarlo. | Sistema |
| RF-1-9-3 | El sistema debe registrar la fecha y el motivo de la desactivación del usuario. | Sistema |
| RF-1-9-4 | El sistema debe impedir que un usuario inactivo inicie sesión o realice acciones en el sistema. | Sistema |
| RF-1-9-5 | El sistema debe registrar la inactivación en los logs de actividad. | Sistema |

---

### CU1.10 — Reactivar Usuario

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-10-1 | El sistema debe permitir únicamente al Administrador TI reactivar usuarios inactivos. | Administrador TI |
| RF-1-10-2 | El sistema debe cambiar el estado del usuario a "Activo" al reactivarlo. | Sistema |
| RF-1-10-3 | El sistema debe registrar la reactivación en los logs de actividad. | Sistema |

---

### CU1.11 — Consultar Logs de Actividad

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-11-1 | El sistema debe permitir al Administrador TI consultar el historial completo de accesos y acciones realizadas mediante los logs. | Administrador TI |

---

### CU1.12 — Validar Roles y Permisos

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-12-1 | El sistema debe validar los roles en el frontend antes de renderizar interfaces o secciones de cada área. | Sistema |
| RF-1-12-2 | El sistema debe validar los roles en el backend en cada petición a endpoints protegidos. | Sistema |
| RF-1-12-3 | El sistema debe rechazar peticiones de usuarios que no posean el rol requerido para el endpoint solicitado. | Sistema |
| RF-1-12-4 | El área de producción NO debe tener acceso a endpoints ni vistas de control de calidad, y viceversa. | Sistema |
| RF-1-12-5 | El sistema debe definir tres niveles de acceso: Administrador (acceso total), Usuario Interno (acceso a su área) y Usuario Externo (solo perfil, pedidos e historial de e-commerce). | Sistema |

---

### CU1.13 — Enviar Correo

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-13-1 | El sistema debe enviar correos electrónicos para los siguientes eventos: creación de usuario, confirmación de cuenta, recuperación de contraseña, confirmación de cambio de contraseña y alerta de bajo stock. | Sistema |
| RF-1-13-2 | Los correos deben contener información clara del evento, instrucciones y, cuando aplique, un enlace con token. | Sistema |

---

### CU1.14 — Generar Token JWT

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-14-1 | El sistema debe generar tokens JWT que incluyan la información del rol y el identificador del usuario. | Sistema |
| RF-1-14-2 | El token JWT debe ser utilizado para autorizar todas las peticiones a endpoints protegidos. | Sistema |

---

### CU1.15 — Validar Token

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-15-1 | El sistema debe validar la firma y la vigencia de todos los tokens JWT recibidos. | Sistema |
| RF-1-15-2 | El sistema debe rechazar peticiones con tokens expirados o inválidos. | Sistema |

---

### CU1.16 — Registrar Actividad

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-1-16-1 | El sistema debe registrar en logs todas las acciones críticas incluyendo: ID de usuario, acción realizada, entidad afectada, timestamp e IP de origen. | Sistema |
| RF-1-16-2 | Los registros de actividad deben ser consultables por el Administrador TI con filtros por usuario, fecha y tipo de acción. | Sistema |

---

## CU2 — Gestión de Producción Farmacéutica

### CU2.1 — Listar Órdenes de Producción

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-1-1 | El sistema debe mostrar únicamente las órdenes en estado "Para producir" al Supervisor de Producción. | Supervisor de Producción |
| RF-2-1-2 | El sistema debe resaltar en color rojo las órdenes próximas a caducar para llamar la atención del supervisor. | Sistema |
| RF-2-1-3 | El sistema debe cambiar automáticamente a estado "Caducada" las órdenes que excedan su fecha límite y dejar de mostrarlas en este listado. | Sistema |

---

### CU2.2 — Iniciar Orden

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-2-1 | El sistema debe permitir al Supervisor de Producción iniciar una orden en estado "Para producir". | Supervisor de Producción |
| RF-2-2-2 | El sistema debe cambiar el estado de la orden a "Produciendo" al iniciarla. | Sistema |
| RF-2-2-3 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU2.3 — Finalizar Orden

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-3-1 | El sistema debe permitir al Supervisor de Producción finalizar una orden en estado "Produciendo". | Supervisor de Producción |
| RF-2-3-2 | El sistema debe solicitar el número de lote correspondiente y un comentario al finalizar la orden. | Supervisor de Producción |
| RF-2-3-3 | El sistema debe cambiar el estado de la orden a "Finalizada". | Sistema |
| RF-2-3-4 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU2.4 — Crear Lote

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-4-1 | El sistema debe mostrar únicamente fórmulas con estado "Activa" en la selección al crear un lote. | Sistema |
| RF-2-4-2 | El sistema debe generar automáticamente el correlativo del lote con el formato: SIGLAS_FÓRMULA-ID-AÑO (ejemplo: AFC-01-2026). | Sistema |
| RF-2-4-3 | El sistema debe solicitar los campos: Nombre del producto, Fecha de caducidad, No. Orden, Cantidad y Tipo. | Asistente de Planta |
| RF-2-4-4 | El sistema debe crear el lote con estado "Creado". | Sistema |
| RF-2-4-5 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU2.5 — Modificar Lote

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-5-1 | El sistema debe permitir modificar únicamente lotes en estado "Creado". | Asistente de Planta |
| RF-2-5-2 | El sistema debe permitir modificar los campos: Nombre del producto, Fecha de caducidad, No. Orden, Fórmula y Cantidad. | Asistente de Planta |
| RF-2-5-3 | El sistema debe cambiar el estado del lote a "Modificado" tras guardar los cambios. | Sistema |
| RF-2-5-4 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU2.6 — Finalizar Lote

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-6-1 | El sistema debe permitir al Supervisor de Producción finalizar únicamente lotes en estado "Creado", "Modificado" o "Rechazado". | Supervisor de Producción |
| RF-2-6-2 | El sistema debe cambiar el estado del lote a "Finalizado". | Sistema |
| RF-2-6-3 | El sistema debe notificar automáticamente al área de Control de Calidad sobre el lote finalizado. | Sistema |
| RF-2-6-4 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU2.7 — Eliminar Lote

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-7-1 | El sistema debe permitir al Asistente de Planta eliminar lotes en estado "Creado" o "Modificado". | Asistente de Planta |
| RF-2-7-2 | La eliminación debe ser lógica, cambiando el estado del lote a "Eliminado" sin borrar el registro de la base de datos. | Sistema |
| RF-2-7-3 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU2.8 — Crear Fórmula

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-8-1 | El sistema debe permitir al Supervisor de Producción crear nuevas fórmulas farmacéuticas. | Supervisor de Producción |
| RF-2-8-2 | El sistema debe solicitar los campos: Nombre, SIGLA, Fecha de creación, Compuestos y Estado (Activa/Inactiva). | Supervisor de Producción |
| RF-2-8-3 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU2.9 — Modificar Fórmula

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-9-1 | El sistema debe permitir al Supervisor de Producción modificar fórmulas existentes. | Supervisor de Producción |
| RF-2-9-2 | El sistema debe permitir modificar los campos: Nombre, SIGLA, Compuestos y Estado. | Supervisor de Producción |
| RF-2-9-3 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU2.10 — Inactivar Fórmula

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-10-1 | El sistema debe permitir al Supervisor de Producción inactivar fórmulas. | Supervisor de Producción |
| RF-2-10-2 | La eliminación debe ser lógica, cambiando el estado de la fórmula a "Inactiva" sin eliminar el registro. | Sistema |
| RF-2-10-3 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU2.11 — Consultar Logs de Producción

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-11-1 | El sistema debe permitir al Administrador TI consultar el historial de acciones realizadas en el área de producción. | Administrador TI |
| RF-2-11-2 | El sistema debe permitir filtrar los logs por usuario, fecha y tipo de acción. | Administrador TI |

---

### CU2.12 — Registrar Actividad 

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-2-12-1 | El sistema debe registrar automáticamente en logs toda acción crítica del área de producción: creación, modificación, finalización y eliminación de lotes, fórmulas y órdenes. | Sistema |
| RF-2-12-2 | Cada registro de log debe incluir: ID de usuario, acción, entidad afectada y timestamp. | Sistema |

---

## CU3 — Gestión de Control de Calidad

### CU3.1 — Listar Lotes Finalizados

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-3-1-1 | El sistema debe mostrar todos los lotes en estado "Finalizado" al Supervisor de Control de Calidad. | Supervisor de QC |
| RF-3-1-2 | El sistema debe mostrar para cada lote: correlativo, nombre del producto, fecha de caducidad, No. orden y cantidad. | Sistema |

---

### CU3.2 — Asignar Análisis

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-3-2-1 | El sistema debe permitir al Supervisor de QC asignar lotes finalizados a un Operador de QC para su análisis. | Supervisor de QC |
| RF-3-2-2 | El sistema debe cambiar el estado del lote a "Analizando" tras la asignación. | Sistema |
| RF-3-2-3 | El sistema debe registrar qué operador fue asignado y la fecha de asignación. | Sistema |
| RF-3-2-4 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU3.3 — Realizar Análisis

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-3-3-1 | El sistema debe permitir al Operador de QC documentar los resultados del análisis realizado al lote. | Operador de QC |
| RF-3-3-2 | El sistema debe mostrar al operador únicamente los lotes que le fueron asignados y que estén en estado "Analizando". | Sistema |
| RF-3-3-3 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU3.4 — Liberar Lote

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-3-4-1 | El sistema debe permitir al Supervisor de QC liberar únicamente lotes en estado "Aprobado". | Supervisor de QC |
| RF-3-4-2 | El sistema debe cambiar el estado del lote a "Liberado". | Sistema |
| RF-3-4-3 | El sistema debe notificar automáticamente al área de Inventario sobre el lote liberado. | Sistema |
| RF-3-4-4 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU3.5 — Consultar Logs de Calidad

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-3-5-1 | El sistema debe permitir al Administrador TI consultar el historial de acciones realizadas en el área de control de calidad. | Administrador TI |
| RF-3-5-2 | El sistema debe permitir filtrar los logs por usuario, fecha y tipo de acción. | Administrador TI |

---

### CU3.6 — Aprobar/Rechazar Lote

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-3-6-1 | El sistema debe permitir al Operador de QC aprobar o rechazar el lote analizado. | Operador de QC |
| RF-3-6-2 | El sistema debe solicitar un comentario obligatorio con los resultados del análisis o justificación del rechazo. | Operador de QC |
| RF-3-6-3 | Si el lote es aprobado, el sistema debe cambiar su estado a "Aprobado". | Sistema |
| RF-3-6-4 | Si el lote es rechazado, el sistema debe cambiar su estado a "Rechazado" y notificar al área de Producción para que realice correcciones. | Sistema |
| RF-3-6-5 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU3.7 — Registrar Actividad *(include)*

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-3-7-1 | El sistema debe registrar automáticamente en logs toda acción crítica del área de QC: asignación, aprobación, rechazo y liberación de lotes. | Sistema |
| RF-3-7-2 | Cada registro debe incluir: ID de usuario, acción, entidad afectad y timestamp e IP. | Sistema |

---

## CU4 — Gestión de Planificación de Producción

### CU4.1 — Crear Orden de Producción

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-4-1-1 | El sistema debe generar automáticamente el número de orden con el formato: PLN-ID-AÑO. | Sistema |
| RF-4-1-2 | El sistema debe solicitar los campos: Descripción, Producto a producir y Cantidad. | Jefe de Planificación |
| RF-4-1-3 | El sistema debe registrar automáticamente la fecha de creación. | Sistema |
| RF-4-1-4 | El sistema debe crear la orden con estado "Creado". | Sistema |
| RF-4-1-5 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU4.2 — Modificar Orden

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-4-2-1 | El sistema debe permitir al Jefe de Planificación modificar órdenes en estado "Creado". | Jefe de Planificación |
| RF-4-2-2 | El sistema debe cambiar el estado de la orden a "Modificando" al guardar los cambios. | Sistema |
| RF-4-2-3 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU4.3 — Enviar Orden a Producción

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-4-3-1 | El sistema debe validar que la orden esté en estado "Creado" o "Modificando" antes de enviarla. | Sistema |
| RF-4-3-2 | El sistema debe cambiar el estado de la orden a "Para producir" al enviarla. | Sistema |
| RF-4-3-3 | El sistema debe notificar automáticamente al área de Producción sobre la nueva orden disponible. | Sistema |
| RF-4-3-4 | El sistema debe registrar la fecha de aprobación/envío de la orden. | Sistema |
| RF-4-3-5 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU4.4 — Listar Órdenes Caducadas

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-4-4-1 | El sistema debe mostrar al Asistente de Planificación todas las órdenes con estado "Caducada". | Asistente de Planificación |
| RF-4-4-2 | El sistema debe mostrar para cada orden: No. Orden, Descripción, Producto, Fecha de creación y Estado. | Sistema |

---

### CU4.5 — Generar Nueva Orden

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-4-5-1 | El sistema debe permitir al Asistente de Planificación generar una nueva orden a partir de una orden caducada. | Asistente de Planificación |
| RF-4-5-2 | La nueva orden debe crearse con estado "Creado" para que el Jefe de Planificación la revise y envíe a producción. | Sistema |
| RF-4-5-3 | El sistema debe generar automáticamente un nuevo número de orden con el formato PLN-ID-AÑO. | Sistema |
| RF-4-5-4 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU4.6 — Eliminar Orden Caducada

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-4-6-1 | El sistema debe permitir al Asistente de Planificación eliminar órdenes en estado "Caducada". | Asistente de Planificación |
| RF-4-6-2 | La eliminación debe ser lógica, cambiando el estado a "Eliminado" sin borrar el registro. | Sistema |
| RF-4-6-3 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU4.7 — Consultar Logs de Planificación

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-4-7-1 | El sistema debe permitir al Administrador TI consultar el historial de acciones realizadas en el área de planificación. | Administrador TI |
| RF-4-7-2 | El sistema debe permitir filtrar los logs por usuario, fecha y tipo de acción. | Administrador TI |

---

### CU4.8 — Generar Número de Orden *(include)*

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-4-8-1 | El sistema debe generar automáticamente números de orden con el formato PLN-ID-AÑO, donde ID es un correlativo único y AÑO es el año de creación. | Sistema |
| RF-4-8-2 | El número generado debe ser único e irrepetible dentro del sistema. | Sistema |

---

### CU4.9 — Registrar Actividad *(include)*

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-4-9-1 | El sistema debe registrar automáticamente en logs toda acción crítica del área de planificación: creación, modificación, envío y eliminación de órdenes. | Sistema |
| RF-4-9-2 | Cada registro debe incluir: ID de usuario, acción, entidad afectada, timestamp e IP. | Sistema |

---

## CU5 — Gestión de Inventario y Distribución

### CU5.1 — Listar Lotes Liberados

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-5-1-1 | El sistema debe mostrar al Supervisor de Inventario todos los lotes en estado "Liberado" disponibles para trasladar a inventario. | Supervisor de Inventario |
| RF-5-1-2 | El sistema debe mostrar para cada lote: correlativo, producto, cantidad, tipo y fecha de caducidad. | Sistema |

---

### CU5.2 — Trasladar Lote a Inventario

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-5-2-1 | El sistema debe permitir trasladar únicamente lotes en estado "Liberado". | Supervisor de Inventario |
| RF-5-2-2 | El sistema debe crear un registro en la tabla de inventario con los campos: Producto, Tipo, Cantidad, Fecha de caducidad, No. Lote y Fecha de ingreso. | Sistema |
| RF-5-2-3 | El sistema debe cambiar el estado del lote a "Inventariado". | Sistema |
| RF-5-2-4 | El sistema debe actualizar el stock del producto sumando la cantidad del lote trasladado. | Sistema |
| RF-5-2-5 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU5.3 — Consultar Stock General

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-5-3-1 | El sistema debe mostrar todos los productos en inventario con sus cantidades actuales al Supervisor de Inventario. | Supervisor de Inventario |
| RF-5-3-2 | El sistema debe resaltar en color rojo los productos con stock igual a 0 o menor a 100 unidades. | Sistema |
| RF-5-3-3 | El sistema debe mostrar la opción "Notificar" únicamente para los productos con bajo stock (0 o menor a 100). | Sistema |

---

### CU5.4 — Notificar Bajo Stock 

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-5-4-1 | El sistema debe permitir al Supervisor de Inventario enviar una notificación de bajo stock al Jefe de Planificación desde el listado de stock. | Supervisor de Inventario |
| RF-5-4-2 | El correo de notificación debe incluir: nombre del producto, stock actual y fecha de notificación. | Sistema |
| RF-5-4-3 | El sistema debe registrar la notificación en los logs. | Sistema |

---

### CU5.5 — Crear Pedido

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-5-5-1 | El sistema debe generar automáticamente el número de pedido con el formato: VTN-ID-AÑO. | Sistema |
| RF-5-5-2 | El sistema debe solicitar los campos: Cliente, NIT del cliente, Dirección de entrega, Producto, Cantidad y Precio. | Operador de Inventario |
| RF-5-5-3 | El sistema debe validar que exista stock suficiente del producto antes de confirmar la creación del pedido. | Sistema |
| RF-5-5-4 | El sistema debe descontar automáticamente la cantidad del inventario al crear el pedido. | Sistema |
| RF-5-5-5 | El sistema debe crear el pedido con estado "Creado". | Sistema |
| RF-5-5-6 | El sistema debe registrar la acción en los logs . | Sistema |

---

### CU5.6 — Enviar Pedido

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-5-6-1 | El sistema debe permitir al Operador de Inventario marcar un pedido como enviado. | Operador de Inventario |
| RF-5-6-2 | El sistema debe cambiar el estado del pedido a "En tránsito". | Sistema |
| RF-5-6-3 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU5.7 — Finalizar Pedido

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-5-7-1 | El sistema debe permitir al Operador de Inventario marcar un pedido como finalizado. | Operador de Inventario |
| RF-5-7-2 | El sistema debe cambiar el estado del pedido a "Finalizado". | Sistema |
| RF-5-7-3 | El sistema debe registrar la acción en los logs. | Sistema |

---

### CU5.8 — Consultar Logs de Inventario

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-5-8-1 | El sistema debe permitir al Administrador TI consultar el historial de acciones realizadas en el área de inventario. | Administrador TI |
| RF-5-8-2 | El sistema debe permitir filtrar los logs por usuario, fecha y tipo de acción. | Administrador TI |

---

### CU5.9 — Actualizar Inventario *(include)*

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-5-9-1 | El sistema debe actualizar el stock del producto al trasladar un lote a inventario (suma de cantidad). | Sistema |
| RF-5-9-2 | El sistema debe actualizar el stock del producto al crear un pedido (descuento de cantidad). | Sistema |
| RF-5-9-3 | El sistema debe garantizar que el stock nunca sea negativo. | Sistema |

---

### CU5.10 — Registrar Actividad *(include)*

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-5-10-1 | El sistema debe registrar automáticamente en logs toda acción crítica del área de inventario: traslado de lotes, notificaciones de stock, creación, envío y finalización de pedidos. | Sistema |
| RF-5-10-2 | Cada registro debe incluir: ID de usuario, acción, entidad afectada, timestamp e IP. | Sistema |

---

## CU6 — Gestión de Notificaciones

Microservicio transversal (`ms-notifications`) que centraliza el envío de correos electrónicos para todos los eventos del sistema. Los demás microservicios lo invocan vía NATS; nunca expone HTTP directamente.

---

### CU6.1 — Enviar Correo de Credenciales de Acceso

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-6-1-1 | El sistema debe enviar automáticamente un correo al nuevo empleado con sus credenciales (username y contraseña temporal) al momento de ser registrado. | Sistema |
| RF-6-1-2 | El correo debe incluir: nombre del empleado, username generado, contraseña temporal e instrucciones para el primer acceso. | Sistema |
| RF-6-1-3 | El envío debe realizarse mediante una plantilla predefinida activada por el evento de creación de usuario en `ms-users`. | Sistema |

---

### CU6.2 — Enviar Correo de Confirmación de Cuenta

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-6-2-1 | El sistema debe enviar un correo de confirmación con un enlace que incluya un token JWT de caducidad de 1 minuto al momento del registro. | Sistema |
| RF-6-2-2 | El correo debe indicar claramente que el enlace expira en 1 minuto y que el usuario debe confirmar antes de poder iniciar sesión. | Sistema |
| RF-6-2-3 | Si el token caduca, el sistema debe permitir solicitar un nuevo correo de confirmación. | Sistema |

---

### CU6.3 — Enviar Correo de Recuperación de Contraseña

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-6-3-1 | El sistema debe enviar un correo con un enlace de restablecimiento que incluya un token JWT único con caducidad de 2 minutos. | Sistema |
| RF-6-3-2 | El correo debe incluir instrucciones claras y advertencia sobre la caducidad del enlace. | Sistema |
| RF-6-3-3 | El sistema no debe revelar si el correo solicitado existe o no en la base de datos, por seguridad. | Sistema |

---

### CU6.4 — Enviar Confirmación de Cambio de Contraseña

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-6-4-1 | El sistema debe enviar un correo de confirmación al usuario cuando su contraseña haya sido cambiada exitosamente. | Sistema |
| RF-6-4-2 | El correo debe indicar la fecha y hora del cambio, y sugerir contactar al Administrador TI si el usuario no realizó la acción. | Sistema |

---

### CU6.5 — Notificar Bajo Stock de Inventario

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-6-5-1 | El sistema debe enviar un correo de alerta de bajo stock al Jefe de Planificación cuando el Supervisor de Inventario lo solicite desde el módulo de inventario. | Sistema |
| RF-6-5-2 | El correo debe incluir: nombre del producto, stock actual, número de lote y fecha de la notificación. | Sistema |
| RF-6-5-3 | El sistema debe registrar que el producto ya fue notificado para evitar envíos duplicados del mismo lote. | Sistema |
| RF-6-5-4 | El flag de notificado debe resetearse automáticamente cuando ingrese nuevo stock del mismo producto. | Sistema |

---

### CU6.6 — Gestionar Plantillas de Correo *(include)*

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-6-6-1 | El sistema debe utilizar plantillas HTML predefinidas para cada tipo de correo: credenciales, confirmación de cuenta, recuperación de contraseña, confirmación de cambio y bajo stock. | Sistema |
| RF-6-6-2 | Cada plantilla debe recibir variables de contexto (nombre, token, stock, etc.) inyectadas dinámicamente en el momento del envío. | Sistema |
| RF-6-6-3 | El sistema debe manejar errores de envío sin interrumpir el flujo del microservicio que originó la notificación. | Sistema |

---

## Requerimientos Transversales

### Logs y Auditoría Global

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-T-1 | El sistema debe registrar en logs todas las acciones críticas con: ID de usuario, acción, entidad afectada, timestamp e IP de origen. | Sistema |
| RF-T-2 | El Administrador TI debe poder consultar logs de cualquier área con filtros por usuario, fecha y tipo de acción. | Administrador TI |

---

### Notificaciones por Correo

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-T-3 | El sistema debe enviar correos para: creación de usuario, confirmación de cuenta, recuperación de contraseña, confirmación de cambio de contraseña y alerta de bajo stock. | Sistema |
| RF-T-4 | Los tokens de verificación enviados por correo deben tener una caducidad de 1 minuto (confirmación) y 2 minutos (recuperación de contraseña). | Sistema |

---

### Gestión de Estados

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-T-5 | Cada entidad del sistema debe transitar por sus estados definidos de forma secuencial, sin permitir saltos inválidos entre estados. | Sistema |
| RF-T-6 | Todas las eliminaciones deben ser lógicas: cambio de estado a "Inactivo" o "Eliminado", nunca borrado físico del registro. | Sistema |

---