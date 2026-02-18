---
title: Requerimientos No Funcionales

---

# Drivers RNF (Requerimientos No Funcionales)
## Sistema PHARM-USAC.SA

Este documento presenta los drivers de requerimientos no funcionales basados en los atributos de calidad del sistema.

Cada driver se identifica con un código **RNF-X**, donde **X** es el número secuencial del requerimiento.

---

## DESEMPEÑO

**RNF-1: Tiempo de Respuesta de Endpoints**  
**Descripción:** Los endpoints del API Gateway deben responder en menos de 2 segundos para el 95% de las peticiones bajo carga normal.  
**Atributo de Calidad:** Desempeño  
**Métrica:** Percentil 95 < 2s

**RNF-2: Tiempo de Respuesta de Autenticación**  
**Descripción:** El proceso de login y generación de JWT debe completarse en menos de 1 segundo.  
**Atributo de Calidad:** Desempeño  
**Métrica:** Login < 1s

**RNF-3: Consulta de Stock**  
**Descripción:** La consulta de stock general debe completarse en menos de 3 segundos incluso con más de 1000 productos.  
**Atributo de Calidad:** Desempeño  
**Métrica:** Consulta < 5s

---

## ESCALABILIDAD

**RNF-4: Escalabilidad Horizontal de Microservicios**  
**Descripción:** Cada microservicio debe poder escalar horizontalmente mediante réplicas en Kubernetes sin degradación de rendimiento.  
**Atributo de Calidad:** Escalabilidad  
**Métrica:** Soporte de 3+ réplicas por servicio

**RNF-5: Manejo de Carga Concurrente**  
**Descripción:** El sistema debe soportar al menos 100 usuarios concurrentes sin degradación del tiempo de respuesta.  
**Atributo de Calidad:** Escalabilidad  
**Métrica:** 100 usuarios concurrentes con response time < 5s

---

## DISPONIBILIDAD

**RNF-6: Disponibilidad del Sistema**  
**Descripción:** El sistema debe mantener una disponibilidad del 99% mensual (máximo 7.2 horas de downtime por mes).  
**Atributo de Calidad:** Disponibilidad  
**Métrica:** Uptime ≥ 99%

**RNF-7: Recuperación Automática de Pods**  
**Descripción:** Los pods caídos deben ser reiniciados automáticamente por Kubernetes en menos de 2 minutos.  
**Atributo de Calidad:** Disponibilidad  
**Métrica:** Reinicio automático < 2 min

---

## SEGURIDAD

**RNF-8: Autenticación JWT**  
**Descripción:** Todos los endpoints protegidos deben validar tokens JWT antes de procesar la petición.  
**Atributo de Calidad:** Seguridad  
**Métrica:** 100% de endpoints protegidos validados

**RNF-9: Encriptación de Contraseñas**  
**Descripción:** Las contraseñas deben ser almacenadas utilizando bcrypt con factor de costo mínimo de 10.  
**Atributo de Calidad:** Seguridad  
**Métrica:** bcrypt con cost ≥ 10

**RNF-10: Validación de Roles en Frontend y Backend**  
**Descripción:** Los roles deben ser validados tanto en la interfaz como en los endpoints para evitar accesos no autorizados.  
**Atributo de Calidad:** Seguridad  
**Métrica:** Doble validación (frontend + backend)

**RNF-11: Aislamiento de Áreas**  
**Descripción:** Los usuarios de un área no deben poder acceder a endpoints de otras áreas sin el rol correspondiente.  
**Atributo de Calidad:** Seguridad  
**Métrica:** Rechazo 100% de peticiones sin rol

**RNF-12: Gestión de Secrets**  
**Descripción:** Las credenciales y datos sensibles deben ser almacenados en Kubernetes Secrets al estar desplegado el sistema en la nube, al estar en un entorno onpremise deben colocarse en variables de entorno.  
**Atributo de Calidad:** Seguridad  
**Métrica:** 0 credenciales en código

---

## CONFIABILIDAD

**RNF-13: Transacciones de Base de Datos**  
**Descripción:** Todas las operaciones críticas (creación de pedidos, traslado de lotes) deben ser transaccionales y con rollback automático en caso de error.  
**Atributo de Calidad:** Confiabilidad  
**Métrica:** 100% transacciones ACID

**RNF-14: Logs de Actividad**  
**Descripción:** El 100% de las acciones críticas deben ser registradas en los logs con timestamp, usuario y detalle de la acción.  
**Atributo de Calidad:** Confiabilidad, Auditoría  
**Métrica:** 100% acciones registradas

**RNF-15: Integridad de Estados**  
**Descripción:** Las transiciones de estado deben ser validadas para evitar estados inconsistentes (ej: un lote no puede pasar de "Creado" a "Liberado" sin pasar por "Aprobado").  
**Atributo de Calidad:** Confiabilidad  
**Métrica:** 0% estados inconsistentes

---

## USABILIDAD

**RNF-16: Mensajes de Error Claros**  
**Descripción:** Los mensajes de error deben indicar específicamente qué campo falló y qué se esperaba (no mensajes genéricos).  
**Atributo de Calidad:** Usabilidad  
**Métrica:** Mensajes específicos en 100% de validaciones

**RNF-17: Códigos de Respuesta HTTP Estándar**  
**Descripción:** El sistema debe utilizar códigos HTTP estándar: 200 (OK), 201 (Created), 400 (Bad Request), 401 (Unauthorized), 403 (Forbidden), 404 (Not Found), 500 (Internal Error).  
**Atributo de Calidad:** Usabilidad  
**Métrica:** Uso correcto de códigos HTTP

---

## MANTENIBILIDAD

**RNF-18: Separación de Bases de Datos**  
**Descripción:** Cada microservicio debe tener su propia base de datos independiente sin foreign keys a otras bases.  
**Atributo de Calidad:** Mantenibilidad  
**Métrica:** 1 BD por microservicio

**RNF-19: Comunicación Asíncrona via NATS**  
**Descripción:** La comunicación entre microservicios debe ser mediante eventos NATS, no llamadas HTTP directas.  
**Atributo de Calidad:** Mantenibilidad, Escalabilidad  
**Métrica:** 0 llamadas HTTP entre microservicios en Sprint 2

**RNF-20: Código Limpio y Documentado**  
**Descripción:** El código debe seguir principios SOLID y estar documentado con comentarios en funciones complejas.  
**Atributo de Calidad:** Mantenibilidad  
**Métrica:** Revisiones de código aprobadas

---

## PORTABILIDAD

**RNF-21: Despliegue en Kubernetes**  
**Descripción:** Todos los microservicios deben ser desplegables en cualquier cluster de Kubernetes sin modificaciones.  
**Atributo de Calidad:** Portabilidad  
**Métrica:** Deploy exitoso en K8s local

**RNF-22: Configuración Externalizada**  
**Descripción:** Las configuraciones específicas del entorno deben estar en ConfigMaps y Secrets, no en el código.  
**Atributo de Calidad:** Portabilidad  
**Métrica:** 0 configuraciones hardcodeadas

**RNF-23: Compatibilidad de Base de Datos**  
**Descripción:** El sistema debe funcionar con PostgreSQL versión 13 o superior.  
**Atributo de Calidad:** Portabilidad  
**Métrica:** Compatibilidad con PostgreSQL 13+

---

## RESTRICCIONES TÉCNICAS

**RNF-24: Stack Tecnológico**  
**Descripción:** El backend debe estar desarrollado en NestJS con TypeScript.  
**Atributo de Calidad:** Restricción  
**Métrica:** 100% backend en NestJS

**RNF-25: Comunicación via NATS**  
**Descripción:** El sistema de mensajería entre microservicios debe ser NATS (no RabbitMQ, Kafka u otros).  
**Atributo de Calidad:** Restricción  
**Métrica:** NATS como único message broker

**RNF-26: Orquestación con Kubernetes**  
**Descripción:** El despliegue debe ser mediante Kubernetes (no Docker Compose en producción).  
**Atributo de Calidad:** Restricción  
**Métrica:** Deploy en K8s

**RNF-27: Arquitectura de Microservicios**  
**Descripción:** El sistema debe estar basado en microservicios independientes, no monolito.  
**Atributo de Calidad:** Restricción  
**Métrica:** Mínimo 5 microservicios

**RNF-28: API Gateway Único**  
**Descripción:** El acceso externo debe ser únicamente a través del API Gateway (puerto NodePort). Los microservicios no deben tener Services expuestos.  
**Atributo de Calidad:** Restricción, Seguridad  
**Métrica:** 1 Service NodePort (Gateway), resto ClusterIP

---

## OBSERVABILIDAD

**RNF-29: Health Checks**  
**Descripción:** Cada microservicio debe exponer un endpoint /health para validación de Kubernetes.  
**Atributo de Calidad:** Mantenibilidad  
**Métrica:** 100% microservicios con /health

---