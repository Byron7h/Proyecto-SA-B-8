 REQUERIMIENTOS FUNCIONALES — PHARM USAC.SA
## Organizados por Microservicio

Cada requerimiento se identifica con el código **RF-[MS]-[N]**, donde:
- **MS** = identificador del microservicio
- **N** = número secuencial dentro del microservicio

---

# MS-USERS-TICKETS

## Fase 1 — Gestión de Usuarios y Seguridad

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-UT-1 | El sistema debe permitir al Administrador TI crear credenciales para nuevos empleados. | Administrador TI |
| RF-UT-2 | El sistema debe solicitar los datos obligatorios del empleado: Nombre, Apellidos, DPI, Correo electrónico, Teléfono, Dirección y Rol. | Administrador TI |
| RF-UT-3 | El sistema debe generar automáticamente el username a partir del nombre completo del empleado. | Sistema |
| RF-UT-4 | El sistema debe generar automáticamente una contraseña aleatoria segura. | Sistema |
| RF-UT-5 | El sistema debe enviar un correo con las credenciales generadas al nuevo empleado (vía ms-notifications). | Sistema |
| RF-UT-6 | El sistema debe enviar un correo de confirmación con token de caducidad de 1 minuto (vía ms-notifications). | Sistema |
| RF-UT-7 | El sistema debe crear el usuario con estado "Pendiente de Confirmación"; no podrá acceder hasta confirmar el correo y cambiar la contraseña. | Sistema |
| RF-UT-8 | El sistema debe permitir el auto-registro de clientes externos que deseen comprar productos por mayor. | Cliente |
| RF-UT-9 | El sistema debe solicitar los datos del cliente: Nombre de empresa/persona, NIT, Dirección, Correo electrónico, Username y Número de teléfono. | Cliente |
| RF-UT-10 | El sistema debe validar que el correo electrónico no esté previamente registrado. | Sistema |
| RF-UT-11 | El sistema debe autenticar usuarios mediante username/correo electrónico y contraseña. | Usuario Interno, Cliente |
| RF-UT-12 | El sistema debe validar que el usuario esté confirmado y en estado activo antes de permitir el acceso. | Sistema |
| RF-UT-13 | El sistema debe generar un token JWT con la información del rol del usuario al autenticar. | Sistema |
| RF-UT-14 | El sistema debe redirigir al usuario al área correspondiente según su rol después del inicio de sesión. | Sistema |
| RF-UT-15 | El sistema debe permitir al usuario confirmar su cuenta mediante el enlace enviado por correo electrónico. | Usuario Interno, Cliente |
| RF-UT-16 | El sistema debe validar que el token de confirmación sea válido y no haya caducado (caducidad: 1 minuto). | Sistema |
| RF-UT-17 | El sistema debe cambiar el estado del usuario a "Activo" tras la confirmación exitosa del correo. | Sistema |
| RF-UT-18 | El sistema debe obligar al usuario a cambiar la contraseña generada automáticamente en su primer acceso. | Usuario Interno |
| RF-UT-19 | El sistema debe validar que la nueva contraseña cumpla con los criterios mínimos de seguridad. | Sistema |
| RF-UT-20 | El sistema debe permitir a cada usuario consultar su información personal. | Usuario Interno, Cliente |
| RF-UT-21 | El sistema debe permitir a los usuarios internos modificar únicamente: Correo electrónico, Teléfono y Dirección. | Usuario Interno |
| RF-UT-22 | El sistema debe permitir a los clientes modificar: NIT, Dirección, Correo electrónico, Username y Número de teléfono. | Cliente |
| RF-UT-23 | El sistema debe ofrecer la opción "¿Olvidaste tu contraseña?" en la pantalla de inicio de sesión. | Usuario Interno, Cliente |
| RF-UT-24 | El sistema debe solicitar el correo electrónico registrado y verificar su existencia en la base de datos al iniciar la recuperación. | Sistema |
| RF-UT-25 | El sistema debe generar un token JWT único de recuperación con caducidad de 2 minutos. | Sistema |
| RF-UT-26 | El sistema debe enviar un correo con el enlace de restablecimiento que incluye el token de recuperación (vía ms-notifications). | Sistema |
| RF-UT-27 | El sistema debe permitir al usuario ingresar y confirmar una nueva contraseña al acceder al enlace de recuperación. | Usuario Interno, Cliente |
| RF-UT-28 | El sistema debe validar que el token de recuperación sea válido y no haya expirado. | Sistema |
| RF-UT-29 | El sistema debe enviar un correo de confirmación indicando que la contraseña fue modificada exitosamente (vía ms-notifications). | Sistema |
| RF-UT-30 | El sistema debe permitir al Administrador TI listar todos los usuarios registrados. | Administrador TI |
| RF-UT-31 | El sistema debe permitir filtrar la lista de usuarios por: Estado (Activo/Inactivo), Rol, Nombre y Correo electrónico. | Administrador TI |
| RF-UT-32 | El sistema debe permitir exportar la lista de usuarios en formato CSV o PDF. | Administrador TI |
| RF-UT-33 | El sistema debe permitir al Administrador TI inactivar usuarios; el registro no se elimina físicamente de la base de datos. | Administrador TI |
| RF-UT-34 | El sistema debe cambiar el estado del usuario a "Inactivo" al desactivarlo y registrar la fecha y motivo. | Sistema |
| RF-UT-35 | El sistema debe impedir que un usuario inactivo inicie sesión o realice acciones en el sistema. | Sistema |
| RF-UT-36 | El sistema debe permitir únicamente al Administrador TI reactivar usuarios inactivos. | Administrador TI |
| RF-UT-37 | El sistema debe permitir al Administrador TI consultar el historial completo de accesos y acciones mediante los logs, con filtros por usuario, fecha y tipo de acción. | Administrador TI |
| RF-UT-38 | El sistema debe validar los roles en el frontend antes de renderizar interfaces y en el backend en cada petición a endpoints protegidos. | Sistema |
| RF-UT-39 | El sistema debe rechazar peticiones de usuarios que no posean el rol requerido para el endpoint solicitado. | Sistema |
| RF-UT-40 | El sistema debe definir tres niveles de acceso: Administrador (total), Usuario Interno (su área) y Usuario Externo (perfil, pedidos e historial). | Sistema |
| RF-UT-41 | El sistema debe generar tokens JWT que incluyan el rol e identificador del usuario, y utilizarlos para autorizar todas las peticiones a endpoints protegidos. | Sistema |
| RF-UT-42 | El sistema debe validar la firma y vigencia de todos los tokens JWT recibidos, rechazando los expirados o inválidos. | Sistema |
| RF-UT-43 | El sistema debe registrar en logs todas las acciones críticas incluyendo: ID de usuario, acción realizada, entidad afectada, timestamp e IP de origen. | Sistema |

## Fase 2 — Sistema de Tickets y Soporte

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-UT-44 | El sistema debe permitir a usuarios internos y clientes crear tickets de soporte con los campos: Título, Descripción, Tipo y Prioridad. | Usuario Interno, Cliente |
| RF-UT-45 | El sistema debe generar automáticamente un número de ticket con el formato TKT-ID-AÑO y crearlo con estado "Abierto". | Sistema |
| RF-UT-46 | El sistema debe permitir al Administrador TI asignar tickets a responsables, cambiando su estado a "En proceso" y notificando al asignado. | Administrador TI |
| RF-UT-47 | El sistema debe permitir al responsable actualizar el estado del ticket (En proceso → Resuelto), requiriendo un comentario en cada cambio. | Usuario Interno |
| RF-UT-48 | El sistema debe notificar al creador del ticket vía ms-notifications cuando su estado cambie. | Sistema |
| RF-UT-49 | El sistema debe permitir agregar comentarios al ticket, mostrándolos en orden cronológico con fecha y autor. | Usuario Interno, Cliente |
| RF-UT-50 | El sistema debe permitir cerrar tickets en estado "Resuelto", notificar al creador y registrar el cierre. Un ticket cerrado no puede reabrirse. | Usuario Interno, Administrador TI |
| RF-UT-51 | El sistema debe permitir al Administrador TI consultar todos los tickets con filtros por estado, tipo, prioridad, responsable y rango de fechas. | Administrador TI |
| RF-UT-52 | El sistema debe registrar automáticamente el historial de cada ticket: creación, asignación, cambios de estado, comentarios y cierre. | Sistema |

---

# MS-PRODUCTION

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-PR-1 | El sistema debe mostrar únicamente las órdenes en estado "Para producir" al Supervisor de Producción, resaltando en rojo las próximas a caducar. | Supervisor de Producción |
| RF-PR-2 | El sistema debe cambiar automáticamente a estado "Caducada" las órdenes que excedan su fecha límite y dejar de mostrarlas en el listado. | Sistema |
| RF-PR-3 | El sistema debe permitir al Supervisor de Producción iniciar una orden, cambiando su estado a "Produciendo". | Supervisor de Producción |
| RF-PR-4 | El sistema debe permitir al Supervisor de Producción finalizar una orden en estado "Produciendo", solicitando el número de lote y un comentario. El estado cambia a "Finalizada". | Supervisor de Producción |
| RF-PR-5 | El sistema debe mostrar únicamente fórmulas activas al crear un lote y generar el correlativo con el formato SIGLAS_FÓRMULA-ID-AÑO. | Sistema |
| RF-PR-6 | El sistema debe solicitar los campos del lote: Nombre del producto, Fecha de caducidad, No. Orden, Cantidad y Tipo, y crearlo con estado "Creado". | Asistente de Planta |
| RF-PR-7 | El sistema debe permitir al Asistente de Planta modificar lotes en estado "Creado", cambiando su estado a "Modificado" al guardar. | Asistente de Planta |
| RF-PR-8 | El sistema debe permitir al Supervisor de Producción finalizar lotes en estado "Creado", "Modificado" o "Rechazado", cambiándolos a "Finalizado" y notificando a Control de Calidad. | Supervisor de Producción |
| RF-PR-9 | El sistema debe permitir al Asistente de Planta eliminar lotes en estado "Creado" o "Modificado" de forma lógica, cambiando su estado a "Eliminado". | Asistente de Planta |
| RF-PR-10 | El sistema debe permitir al Supervisor de Producción crear fórmulas con los campos: Nombre, SIGLA, Fecha de creación, Compuestos y Estado. | Supervisor de Producción |
| RF-PR-11 | El sistema debe permitir al Supervisor de Producción modificar e inactivar fórmulas existentes de forma lógica. | Supervisor de Producción |
| RF-PR-12 | El sistema debe permitir al Administrador TI consultar los logs del área de producción con filtros por usuario, fecha y tipo de acción. | Administrador TI |
| RF-PR-13 | El sistema debe registrar en logs toda acción crítica del área incluyendo: ID de usuario, acción, entidad afectada y timestamp. | Sistema |

---

# MS-QUALITY

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-QC-1 | El sistema debe mostrar al Supervisor de QC todos los lotes en estado "Finalizado" con sus datos: correlativo, producto, fecha de caducidad, No. orden y cantidad. | Supervisor de QC |
| RF-QC-2 | El sistema debe permitir al Supervisor de QC asignar lotes a un Operador de QC, cambiando el estado a "Analizando" y registrando el operador y fecha de asignación. | Supervisor de QC |
| RF-QC-3 | El sistema debe mostrar al Operador de QC únicamente los lotes asignados a él en estado "Analizando". | Sistema |
| RF-QC-4 | El sistema debe permitir al Operador de QC documentar los resultados del análisis y aprobar o rechazar el lote, solicitando un comentario obligatorio. | Operador de QC |
| RF-QC-5 | Si el lote es aprobado, el sistema cambia su estado a "Aprobado". Si es rechazado, cambia a "Rechazado" y notifica al área de Producción. | Sistema |
| RF-QC-6 | El sistema debe permitir al Supervisor de QC liberar únicamente lotes en estado "Aprobado", cambiándolos a "Liberado" y notificando al área de Inventario. | Supervisor de QC |
| RF-QC-7 | El sistema debe permitir al Administrador TI consultar los logs del área de calidad con filtros por usuario, fecha y tipo de acción. | Administrador TI |
| RF-QC-8 | El sistema debe registrar en logs toda acción crítica del área incluyendo: ID de usuario, acción, entidad afectada, timestamp e IP. | Sistema |

---

# MS-PLANNING

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-PL-1 | El sistema debe permitir al Jefe de Planificación crear órdenes de producción solicitando: Descripción, Producto y Cantidad. El número de orden se genera automáticamente con el formato PLN-ID-AÑO y debe ser único. | Jefe de Planificación |
| RF-PL-2 | El sistema debe crear la orden con estado "Creado" y registrar automáticamente la fecha de creación. | Sistema |
| RF-PL-3 | El sistema debe permitir al Jefe de Planificación modificar órdenes en estado "Creado", cambiando su estado a "Modificando" al guardar. | Jefe de Planificación |
| RF-PL-4 | El sistema debe permitir al Jefe de Planificación enviar órdenes en estado "Creado" o "Modificando" a producción, cambiando su estado a "Para producir" y notificando al área de Producción. | Jefe de Planificación |
| RF-PL-5 | El sistema debe registrar la fecha de envío/aprobación al cambiar la orden a "Para producir". | Sistema |
| RF-PL-6 | El sistema debe mostrar al Asistente de Planificación todas las órdenes en estado "Caducada" con sus datos: No. Orden, Descripción, Producto, Fecha de creación y Estado. | Asistente de Planificación |
| RF-PL-7 | El sistema debe permitir al Asistente de Planificación generar una nueva orden desde una caducada, creándola con estado "Creado" y nuevo número PLN-ID-AÑO. | Asistente de Planificación |
| RF-PL-8 | El sistema debe permitir al Asistente de Planificación eliminar órdenes caducadas de forma lógica, cambiando su estado a "Eliminado". | Asistente de Planificación |
| RF-PL-9 | El sistema debe permitir al Administrador TI consultar los logs del área de planificación con filtros por usuario, fecha y tipo de acción. | Administrador TI |
| RF-PL-10 | El sistema debe registrar en logs toda acción crítica del área incluyendo: ID de usuario, acción, entidad afectada, timestamp e IP. | Sistema |

---

# MS-INVENTORY-ECOMMERCE

## Fase 1 — Gestión de Inventario y Distribución

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-IE-1 | El sistema debe mostrar al Supervisor de Inventario todos los lotes en estado "Liberado" con sus datos: correlativo, producto, cantidad, tipo y fecha de caducidad. | Supervisor de Inventario |
| RF-IE-2 | El sistema debe permitir trasladar únicamente lotes en estado "Liberado" al inventario, creando el registro con los campos: Producto, Tipo, Cantidad, Fecha de caducidad, No. Lote y Fecha de ingreso. | Supervisor de Inventario |
| RF-IE-3 | El sistema debe cambiar el estado del lote a "Inventariado" y sumar su cantidad al stock del producto al trasladarlo. | Sistema |
| RF-IE-4 | El sistema debe mostrar al Supervisor de Inventario todos los productos en inventario con sus cantidades, resaltando en rojo los que tengan stock igual a 0 o menor a 100 unidades. | Supervisor de Inventario |
| RF-IE-5 | El sistema debe mostrar la opción "Notificar" para productos con bajo stock y permitir al Supervisor enviar una alerta al Jefe de Planificación vía ms-notifications. | Supervisor de Inventario |
| RF-IE-6 | El sistema debe registrar que el producto fue notificado para evitar envíos duplicados, reseteando el flag automáticamente cuando ingrese nuevo stock. | Sistema |
| RF-IE-7 | El sistema debe permitir al Operador de Inventario crear pedidos solicitando: Cliente, NIT, Dirección de entrega, Producto, Cantidad y Precio. El número de pedido se genera con el formato VTN-ID-AÑO. | Operador de Inventario |
| RF-IE-8 | El sistema debe validar stock suficiente antes de confirmar el pedido, descontarlo automáticamente del inventario y garantizar que el stock nunca sea negativo. | Sistema |
| RF-IE-9 | El sistema debe crear el pedido con estado "Creado" y permitir al Operador cambiarlo a "En tránsito" al enviarlo y a "Finalizado" al completarlo. | Operador de Inventario |
| RF-IE-10 | El sistema debe permitir al Administrador TI consultar los logs del área de inventario con filtros por usuario, fecha y tipo de acción. | Administrador TI |
| RF-IE-11 | El sistema debe registrar en logs toda acción crítica del área incluyendo: ID de usuario, acción, entidad afectada, timestamp e IP. | Sistema |

## Fase 2 — E-Commerce

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-IE-12 | El sistema debe mostrar el catálogo de productos con disponibilidad e indicación visual de agotados, sin requerir autenticación. | Cliente (público) |
| RF-IE-13 | El sistema debe requerir autenticación para agregar productos al carrito, validando stock disponible antes de agregarlos. | Cliente |
| RF-IE-14 | El sistema debe permitir al cliente gestionar su carrito: ver detalle, modificar cantidades, eliminar productos y recalcular el total automáticamente. | Cliente |
| RF-IE-15 | El sistema debe aplicar automáticamente descuentos por volumen según reglas configurables por el Administrador TI. | Sistema |
| RF-IE-16 | El sistema debe integrar una pasarela de pago, validar stock antes de procesar y no descontar inventario ni generar pedido en caso de fallo. | Sistema |
| RF-IE-17 | Al confirmarse el pago, el sistema debe generar automáticamente un pedido en inventario con formato VTN-ID-AÑO, descontar el stock y publicar un evento vía NATS para notificar al cliente. | Sistema |
| RF-IE-18 | El sistema debe permitir al cliente consultar el historial de sus pedidos con detalle de número, fecha, productos, total, estado y dirección. | Cliente |
| RF-IE-19 | El sistema debe reflejar disponibilidad del catálogo en tiempo real y controlar la concurrencia para evitar sobreventa. | Sistema |

---

# MS-NOTIFICATIONS

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-NO-1 | El sistema debe enviar un correo al nuevo empleado con sus credenciales (username y contraseña temporal) al ser registrado, usando plantilla predefinida. | Sistema |
| RF-NO-2 | El sistema debe enviar un correo de confirmación de cuenta con enlace que incluya un token JWT de caducidad de 1 minuto. | Sistema |
| RF-NO-3 | Si el token de confirmación caduca, el sistema debe permitir solicitar un nuevo correo de confirmación. | Sistema |
| RF-NO-4 | El sistema debe enviar un correo de recuperación de contraseña con enlace que incluya un token JWT de caducidad de 2 minutos, sin revelar si el correo existe en la base de datos. | Sistema |
| RF-NO-5 | El sistema debe enviar un correo de confirmación al usuario cuando su contraseña haya sido cambiada, indicando fecha y hora del cambio. | Sistema |
| RF-NO-6 | El sistema debe enviar un correo de alerta de bajo stock al Jefe de Planificación incluyendo: nombre del producto, stock actual, número de lote y fecha. | Sistema |
| RF-NO-7 | El sistema debe enviar un correo al creador y responsable de un ticket cuando su estado cambie, indicando estado anterior, nuevo y comentario. | Sistema |
| RF-NO-8 | El sistema debe enviar un correo de confirmación de pedido al cliente con: número de pedido, detalle de productos, total pagado y dirección de entrega. | Sistema |
| RF-NO-9 | El sistema debe utilizar plantillas HTML predefinidas para cada tipo de correo, con variables de contexto inyectadas dinámicamente. | Sistema |
| RF-NO-10 | El sistema debe consumir todos los eventos de correo desde una cola NATS, nunca exponer endpoints HTTP directamente, y manejar errores de envío sin interrumpir el flujo del microservicio originante. | Sistema |

---

# Requerimientos Transversales

| Código | Descripción | Actor |
|--------|-------------|-------|
| RF-T-1 | El sistema debe registrar en logs todas las acciones críticas con: ID de usuario, acción, entidad afectada, timestamp e IP de origen. | Sistema |
| RF-T-2 | El Administrador TI debe poder consultar logs de cualquier área con filtros por usuario, fecha y tipo de acción. | Administrador TI |
| RF-T-3 | Los tokens de verificación enviados por correo deben tener caducidad de 1 minuto (confirmación de cuenta) y 2 minutos (recuperación de contraseña). | Sistema |
| RF-T-4 | Todos los correos deben enviarse de forma asíncrona vía NATS hacia ms-notifications, sin bloquear el flujo del microservicio originante. | Sistema |
| RF-T-5 | Cada entidad del sistema debe transitar por sus estados definidos de forma secuencial, sin saltos inválidos entre estados. | Sistema |
| RF-T-6 | Todas las eliminaciones deben ser lógicas: cambio de estado a "Inactivo" o "Eliminado", nunca borrado físico del registro. | Sistema |
| RF-T-7 | La comunicación entre el API Gateway y los microservicios debe ser síncrona (HTTP/gRPC). | Sistema |
| RF-T-8 | La comunicación entre microservicios para eventos debe ser asíncrona mediante NATS. | Sistema |
| RF-T-9 | Ningún microservicio debe acceder directamente a la base de datos de otro microservicio. | Sistema |
| RF-T-10 | El pipeline CI/CD debe ejecutar automáticamente build, test y análisis estático con Qodana en cada commit, bloqueando el merge si se detectan errores críticos. | Sistema / DevOps |
| RF-T-11 | Las imágenes Docker de cada microservicio deben estar versionadas y publicadas en un Container Registry. | Sistema / DevOps |
| RF-T-12 | El despliegue en producción debe realizarse automáticamente mediante rolling update en Kubernetes al hacer merge a main. | Sistema / DevOps |
| RF-T-13 | Cada despliegue en Kubernetes debe configurar escalabilidad automática (HPA) al alcanzar el 80% de utilización de recursos, separando los entornos mediante namespaces. | Sistema / DevOps |