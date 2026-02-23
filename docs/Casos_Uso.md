## Core del Negocio

!["Core"](./imgs/core.svg)

---

### **Descripción formal del Core**

El core del negocio consiste en la gestión integral de los procesos productivos, de control de calidad, planificación y distribución de productos farmacéuticos, garantizando la trazabilidad completa desde la planificación hasta la entrega al cliente final. Permite que la empresa farmacéutica opere asegurando el cumplimiento de buenas prácticas de manufactura, control de calidad riguroso y una gestión de inventario optimizada que soporta tanto operaciones internas como ventas a través de un canal de e-commerce.

---

## Casos de Uso de la Primera Descomposición

**1. CUN 1 - Gestionar usuarios y seguridad del sistema**
**2. CUN 2 - Gestionar producción farmacéutica**
**3. CUN 3 - Gestionar control de calidad**
**4. CUN 4 - Gestionar planificación de producción**
**5. CUN 5 - Gestionar inventario y distribución**
**6. CUN 6 - Gestión de Notificaciones**

!["PrimeraDescomposicion"](./imgs/primeraDescomposicion.svg)

# **Tabla de Objetivos de Negocio (ON)**

| **ID**    | **Descripción del objetivo de negocio**                                                                                                      |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **ON-01** | Garantizar la trazabilidad completa de los productos farmacéuticos desde la planificación hasta la entrega al cliente final.                |
| **ON-02** | Optimizar los procesos de producción reduciendo tiempos de espera y mejorando la eficiencia operativa.                                      |
| **ON-03** | Asegurar el cumplimiento de estándares de calidad farmacéutica mediante control riguroso de lotes y documentación completa.                 |
| **ON-04** | Facilitar la gestión de inventario en tiempo real para evitar desabastecimiento y reducir mermas por caducidad.                             |
| **ON-05** | Expandir los canales de venta mediante una plataforma de e-commerce integrada con la gestión de inventario y distribución.                  |
| **ON-06** | Garantizar la seguridad de la información mediante autenticación robusta, control de acceso basado en roles y auditoría de actividades.     |
| **ON-07** | Implementar una arquitectura escalable basada en microservicios que permita el crecimiento del negocio sin afectar la disponibilidad.       |

---

# **Tabla de Características del Negocio / Sistema (CAR)**

| **ID**     | **Descripción**                                                                                         | **Prioridad** | **Objetivo de negocio asociado** |
| ---------- | ------------------------------------------------------------------------------------------------------- | ------------- | -------------------------------- |
| **CAR-01** | El sistema debe permitir la gestión de usuarios con roles y permisos diferenciados.                    | Alta          | ON-06                            |
| **CAR-02** | El sistema debe permitir la autenticación segura mediante JWT/OAuth2.                                  | Alta          | ON-06                            |
| **CAR-03** | El sistema debe permitir la creación y seguimiento de órdenes de producción.                           | Alta          | ON-01, ON-02                     |
| **CAR-04** | El sistema debe permitir la gestión de lotes con trazabilidad completa.                                | Alta          | ON-01, ON-03                     |
| **CAR-05** | El sistema debe permitir la gestión de fórmulas farmacéuticas.                                         | Alta          | ON-01, ON-02                     |
| **CAR-06** | El sistema debe permitir el análisis y aprobación/rechazo de lotes por control de calidad.             | Alta          | ON-03                            |
| **CAR-07** | El sistema debe permitir la gestión de inventario en tiempo real.                                      | Alta          | ON-04                            |
| **CAR-08** | El sistema debe permitir la gestión de distribución y seguimiento de pedidos.                          | Alta          | ON-04, ON-05                     |
| **CAR-09** | El sistema debe ofrecer un catálogo de productos accesible públicamente.                               | Media         | ON-05                            |
| **CAR-10** | El sistema debe permitir la compra de productos mediante e-commerce con pasarela de pago.              | Media         | ON-05                            |
| **CAR-11** | El sistema debe registrar todas las actividades de usuarios para auditoría (logs).                     | Alta          | ON-06                            |
| **CAR-12** | El sistema debe estar desplegado en una arquitectura de microservicios con Kubernetes.                 | Alta          | ON-07                            |
| **CAR-13** | El sistema debe enviar notificaciones por correo electrónico para eventos críticos.                    | Media         | ON-02, ON-06                     |
| **CAR-14** | El sistema debe validar roles tanto en frontend como en backend para garantizar seguridad.             | Alta          | ON-06                            |

---

# **CDU EXPANDIDOS**

## **CU1 - Gestión de Usuarios y Seguridad**

Este proceso de negocio se encarga de la gestión integral de usuarios del sistema, incluyendo la creación de credenciales, autenticación, autorización, gestión de perfiles y auditoría de actividades. Garantiza que cada usuario tenga acceso únicamente a las funcionalidades que corresponden a su rol, protegiendo la integridad y confidencialidad de la información.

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

### **Diagrama de Casos de Uso Expandido - CU1**

!["cu1"](./imgs/cu1.png)




### **Actores**

- **Administrador (TI)**: Responsable de crear usuarios internos, asignar roles, consultar usuarios y gestionar su estado.
- **Usuario Interno**: Empleado de la empresa que accede al sistema según su rol (Supervisor/Operador de Producción, QC, Planificación, Inventario).
- **Cliente**: Usuario externo que se registra para realizar compras por mayor.

---

### **Diagrama de Casos de Uso Expandido - CU2**
!["cu2"](./imgs/cu2.png)


### **Actores**
- **Administrador (TI)**: Usuario con la capacidad de observar los logs del sistema.
- **Supervisor de Producción**: Responsable de gestionar órdenes de producción, finalizar lotes y administrar fórmulas.
- **Asistente de Planta de Producción**: Operador responsable de crear y modificar lotes.

---

## **CU3 - Gestión de Control de Calidad**

Este proceso de negocio se encarga del control de calidad de los lotes producidos mediante muestreo, análisis y liberación de productos. Garantiza que solo los lotes que cumplen con los estándares de calidad sean trasladados a inventario para su distribución.

### **Descripción Detallada**

El proceso incluye:
- Muestreo de lotes finalizados
- Asignación de análisis a operadores
- Análisis y documentación de resultados
- Aprobación o rechazo de lotes
- Liberación de lotes para inventario

### **Diagrama de Casos de Uso Expandido - CU3**

!["Core"](./imgs/3.svg)

### **Actores**
- **Administrador (TI)**: Usuario con la capacidad de observar los logs del sistema.
- **Supervisor de Control de Calidad**: Responsable de asignar análisis y liberar lotes aprobados.
- **Operador de Control de Calidad**: Responsable de realizar análisis y aprobar/rechazar lotes.

---

## **CU4 - Gestión de Planificación de Producción**

Este proceso de negocio se encarga de la planificación de la producción mediante la creación y gestión de órdenes de producción. Garantiza que las necesidades de producción estén adecuadamente programadas y comunicadas al área de producción.

### **Descripción Detallada**

El proceso incluye:
- Creación de órdenes de producción
- Modificación de órdenes creadas
- Envío de órdenes a producción
- Gestión de órdenes caducadas
- Regeneración de órdenes eliminadas

### **Diagrama de Casos de Uso Expandido - CU4**

!["Core"](./imgs/4.svg)

### **Actores**

- **Administrador (TI)**: Usuario con la capacidad de observar los logs del sistema.
- **Jefe de Planificación**: Responsable de crear, modificar y enviar órdenes de producción.
- **Asistente de Planificación**: Responsable de gestionar órdenes caducadas.

---

## **CU5 - Gestión de Inventario y Distribución**

Este proceso de negocio se encarga de la gestión del inventario de productos terminados y la distribución de pedidos a clientes. Garantiza el control del stock en tiempo real, la preparación adecuada de pedidos y el seguimiento de distribución.

### **Descripción Detallada**

El proceso incluye:
- Traslado de lotes liberados a inventario
- Consulta de stock con alertas de bajo inventario
- Notificación a planificación sobre productos con bajo stock
- Creación y gestión de pedidos de distribución
- Seguimiento de envíos

### **Diagrama de Casos de Uso Expandido - CU5**

!["Core"](./imgs/5.svg)

### **Actores**

- **Administrador (TI)**: Usuario con la capacidad de observar los logs del sistema.
- **Supervisor de Inventario**: Responsable de trasladar lotes a inventario y supervisar el stock.
- **Operador de Inventario**: Responsable de preparar y enviar pedidos.

---

## **CU6 - Gestión de Notificaciones**

Este proceso de negocio se encarga de centralizar el envío de correos electrónicos para eventos críticos del sistema. Garantiza que las áreas y usuarios reciban notificaciones oportunas relacionadas con credenciales de acceso, confirmación de cuenta, recuperación y cambio de contraseña, y alertas de bajo stock.

### **Descripción Detallada**

El proceso incluye:
- Envío de correo de credenciales de acceso
- Envío de correo de confirmación de cuenta 
- Envío de correo de recuperación de contraseña
- Envío de confirmación de cambio de contraseña
- Notificación de bajo stock
- Gestión de plantillas de correo

### **Diagrama de Casos de Uso Expandido - CU6**

!["cu6"](./imgs/cu6.png)

### **Actores**

- **Administrador (TI)**: Responsable de gestionar el envío de correos de credenciales de acceso.
- **Usuario Interno / Cliente**: Responsable de gestionar la confirmación de cuenta, la recuperación de contraseña y la confirmación de cambio de contraseña.
- **Supervisor de Inventario**: Responsable de gestionar las notificaciones de bajo stock.

---
