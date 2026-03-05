# Documentación Scrumban — PHARM-USAC.SA

## Tabla de Contenidos

1. [Metodología — Justificación Scrumban](#1-metodología--justificación-scrumban)
2. [Tablero Kanban](#2-tablero-kanban)
3. [Calendario de Eventos Ágiles](#3-calendario-de-eventos-ágiles)
4. [Sprint 0 — Análisis e Infraestructura](#4-sprint-0--análisis-e-infraestructura)
5. [Sprint 1 — Backend Core](#5-sprint-1--backend-core)
6. [Sprint 2 — Frontend e Integración](#6-sprint-2--frontend-e-integración)

---

## 1. Metodología — Justificación Scrumban

### ¿Qué es Scrumban?

Scrumban es una metodología ágil híbrida que combina los elementos estructurales de Scrum con la gestión visual y continua del flujo de trabajo de Kanban. Tomando lo mejor de cada una para adaptarse a las necesidades del equipo.

### Elementos tomados de cada metodología

| Elemento | Origen | Aplicación en el proyecto |
|---|---|---|
| Sprints con duración fija | Scrum | 3 sprints definidos (Sprint 0: 9 días, Sprint 1: 11 días, Sprint 2: 8 días) |
| Sprint Planning | Scrum | Reunión al inicio de cada sprint para seleccionar y asignar tareas |
| Sprint Retrospectiva | Scrum | Reunión al cierre de cada sprint para identificar mejoras |
| Daily Stand-up | Scrum | Reuniones diarias (~9 PM) para sincronizar avances e impedimentos |
| Tablero visual de tareas | Kanban | Columnas: Backlog → Pendiente → En Curso → Test → Done + Bloqueado |
| Flujo continuo visible | Kanban | Todas las tareas del proyecto visibles en el tablero en todo momento |

### ¿Por qué elegimos Scrumban?

La elección de Scrumban para PHARM-USAC.SA responde a dos razones principales: el contexto de aprendizaje del equipo y la naturaleza distribuida del sistema a construir.

#### Curva de aprendizaje y adaptabilidad

Al momento de iniciar el proyecto, el equipo no contaba con experiencia previa en arquitecturas de microservicios ni en las tecnologías que el proyecto requería: NestJS, NATS como sistema de mensajería, Kubernetes para orquestación y el patrón de comunicación vía tópicos. Esto significaba que una parte importante del tiempo de trabajo iba a destinarse a formación y experimentación, con curvas de aprendizaje que podían ser lentas e impredecibles.

Frente a este escenario, una metodología rígida con alcance fijo habría generado problemas desde el inicio. Scrumban nos permitió estructurar un **Sprint 0 dedicado exclusivamente a análisis y formación**, donde el equipo pudo estudiar las tecnologías, definir la arquitectura y documentar el sistema antes de escribir  código. 

La naturaleza ágil de la metodología también nos dio la flexibilidad de **replanificar sin romper el proceso**: si durante el desarrollo descubríamos que un tópico NATS necesitaba un contrato distinto, o que la integración entre dos microservicios requería un ajuste, podíamos incorporarlo en la siguiente iteración sin afectar la estructura general del proyecto.

#### Arquitectura de microservicios y dependencias entre servicios

El sistema PHARM-USAC.SA está compuesto varios microservicios que se comunican entre sí de manera controlada. Esto introduce un desafío particular: **el trabajo de un integrante puede bloquear o condicionar el trabajo de otro**. Esta cadena de dependencias es exactamente el tipo de problema que Kanban está diseñado para hacer visible.

El **tablero Kanban** del equipo permitió que los tres integrantes tuvieran visibilidad en todo momento sobre el estado de cada microservicio: qué estaba en progreso, qué estaba bloqueado por una dependencia y qué ya estaba listo para ser consumido por otro servicio. Esto fue especialmente valioso porque los microservicios no son módulos aislados; comparten contratos de comunicación vía tópicos NATS que debían coordinarse con precisión.

Adicionalmente, los **daily scrums** cumplieron un rol técnico concreto más allá del seguimiento de avance: fueron el espacio donde el equipo resolvió en tiempo real conflictos de integración. En una arquitectura de microservicios donde la comunicación entre servicios es el núcleo del sistema, estas reuniones diarias funcionaron como el mecanismo de sincronización técnica del equipo.

---

## 2. Tablero Kanban

> **Tablero del proyecto en ClickUp:** [https://app.clickup.com/9017937199/v/s/90174312957](https://app.clickup.com/9017937199/v/s/90174312957)  


### Columnas del Tablero

El tablero Scrumban del equipo está organizado en las siguientes columnas, en orden de flujo de izquierda a derecha:

| Columna | Descripción | Equivalencia |
|---|---|---|
| **Backlog** | Todas las tareas identificadas del proyecto que aún no han sido seleccionadas para un sprint | Product Backlog |
| **Pendiente** | Tareas seleccionadas para el sprint actual, listas para ser tomadas | Sprint Backlog / To Do |
| **En Curso** | Tareas que un integrante está activamente desarrollando | In Progress |
| **Bloqueado** | Tareas que no pueden avanzar por una dependencia externa o impedimento | Blocked |
| **Test** | Tareas completadas pendientes de revisión o prueba por otro integrante (PR abierto) | In Review |
| **Done** | Tareas completadas, revisadas y mergeadas a `develop` | Done |

---
## 3. Calendario de Eventos Ágiles

### Vista General del Calendario

![image](imgs/sprint0_1.png)
![image](imgs/sprint0_2.png)


| Fecha | Día | Evento | Sprint |
|---|---|---|---|
| 5 feb | Jue | Asignación del proyecto | — |
| 8 feb | Dom | **Sprint Planning** | Sprint 0 |
| 9 feb | Lun | Daily | Sprint 0 |
| 10 feb | Mar | Daily | Sprint 0 |
| 11 feb | Mié | Daily | Sprint 0 |
| 13 feb | Vie | **Sprint Retrospective + Sprint Planning** | Sprint 0 → Sprint 1 |
| 16 feb | Lun | Daily | Sprint 1 |
| 17 feb | Mar | Daily | Sprint 1 |
| 18 feb | Mié | Daily | Sprint 1 |
| 19 feb | Jue | Daily | Sprint 1 |
| 20 feb | Vie | Daily | Sprint 1 |
| 23 feb | Lun | Daily | Sprint 1 |
| 24 feb | Mar | **Sprint Retrospective + Sprint Planning** | Sprint 1 → Sprint 2 |
| 25 feb | Mié | Daily | Sprint 2 |
| 26 feb | Jue | Daily | Sprint 2 |
| 27 feb | Vie | Daily | Sprint 2 |
| 2 mar | Lun | Daily | Sprint 2 |
| 3 mar | Mar | Daily | Sprint 2 |
| 4 mar | Mié | **Sprint Retrospective** + **Entrega** | Sprint 2 

> **Horario de todas las reuniones:** ~9:00 PM (GMT-6, Guatemala)  
> **Plataforma:** Google Meet

---

## 4. Sprint 0 — Análisis e Infraestructura

**Periodo:** 5 feb 2026 — 13 feb 2026 (9 días)  
**Objetivo:** Completar el análisis del sistema, definir la arquitectura, documentar casos de uso, requerimientos y contratos de microservicios. Preparar la estructura base del repositorio.

### Sprint 0 Backlog

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| Análisis del enunciado y comprensión del sistema | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Definición de arquitectura de microservicios | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Elección y justificación de tecnologías | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Casos de uso del core y primera descomposición | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Casos de uso expandidos CU1 y CU2 — características | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Casos de uso expandidos CU3 y CU5 | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Requerimientos funcionales del sistema | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Requerimientos no funcionales del sistema | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Contratos de microservicios y tópicos NATS | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Asignación de microservicios por integrante | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Diagrama de arquitectura del sistema | 🟥 Alta | Byron, Edmy, Gerson | En curso |

### Imagen del Tablero — Inicio Sprint 0
![image](imgs/tablero0.png)

![image](imgs/sprint0.png)

### Imagen del Tablero — Final Sprint 0
![image](imgs/final.png)

![image](imgs/final_print0_2.png)


---

## 5. Sprint 1 — Backend Core

**Periodo:** 14 feb 2026 — 24 feb 2026 (11 días)  
**Objetivo:** Implementar el backend completo: todos los microservicios, API Gateway con NATS, bases de datos independientes y Dockerfiles.

### Sprint 1 Backlog

#### Compartidas — API Gateway, Infraestructura y Notificaciones

| Tarea                                                       | Prioridad | Responsable         | Estado al final del Sprint |
| ----------------------------------------------------------- | --------- | ------------------- | -------------------------- |
| Scaffold y configuración del API Gateway                    | 🟥 Alta   | Byron, Edmy, Gerson | Finalizada                 |
| Monorepo base del backend                                   | 🟥 Alta   | Byron, Edmy, Gerson | Finalizada                 |
| Configuración NATS en API Gateway — guards y rutas          | 🟥 Alta   | Byron, Edmy, Gerson | Test                       |
| Configuración de 5 bases de datos PostgreSQL independientes | 🟥 Alta   | Byron, Edmy, Gerson | En curso                   |
| docker-compose.yml para desarrollo local                    | 🟥 Alta   | Byron, Edmy, Gerson | Pendiente                  |
| Diagrama de arquitectura del sistema (Proveniente del Sprint 0) | 🟥 Alta   | Byron, Edmy, Gerson | En curso                   |
| [ms-notifications] Scaffold del microservicio con NATS      | 🟥 Alta   | Edmy, Gerson        | Finalizada                 |
| [ms-notifications] Configuración de proveedor SMTP y plantillas base | 🟥 Alta   | Edmy, Gerson        | Finalizada                 |
| [ms-notifications] Consumidores NATS para eventos de usuarios e inventario | 🟥 Alta   | Edmy, Gerson        | Finalizada                 |
| [ms-notifications] Envío de correos: credenciales, confirmación, recuperación, cambio, bajo stock | 🟥 Alta   | Edmy, Gerson        | Finalizada                 |
| [ms-notifications] Dockerfile                               | 🟥 Alta   | Edmy, Gerson        | Pendiente                  |

#### Edmy — ms-users + ms-quality

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [ms-users] Scaffold del microservicio con NATS | 🟥 Alta | Edmy | Finalizada |
| [ms-users] Base de datos y ERD | 🟥 Alta | Edmy | Finalizada |
| [ms-users] Módulo de autenticación JWT | 🟥 Alta | Edmy | Finalizada |
| [ms-users] Registro de empleados por TI | 🟥 Alta | Edmy | Finalizada |
| [ms-users] Registro de clientes externos | 🟥 Alta | Edmy | Finalizada |
| [ms-users] Verificación de email con token | 🟥 Alta | Edmy | Finalizada |
| [ms-users] Recuperación y restablecimiento de contraseña | 🟨 Media | Edmy | Finalizada |
| [ms-users] Perfil de usuario y actualización de datos | 🟨 Media | Edmy | Finalizada |
| [ms-users] Gestión de usuarios por Admin | 🟨 Media | Edmy | Finalizada |
| [ms-users] Logging de actividad del sistema | 🟨 Media | Edmy | Finalizada |
| [ms-users] Dockerfile | 🟥 Alta | Edmy | Pendiente |
| [ms-quality] Scaffold del microservicio con NATS | 🟥 Alta | Edmy | Finalizada |
| [ms-quality] Base de datos y ERD | 🟥 Alta | Edmy | Finalizada |
| [ms-quality] Recepción de lotes finalizados | 🟥 Alta | Edmy | Finalizada |
| [ms-quality] Asignación y análisis de lotes | 🟥 Alta | Edmy | Finalizada |
| [ms-quality] Dockerfile | 🟥 Alta | Edmy | Pendiente |

#### Byron — ms-production

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [ms-production] Scaffold del microservicio con NATS | 🟥 Alta | Byron | Finalizada |
| [ms-production] Base de datos y ERD | 🟥 Alta | Byron | Finalizada |
| [ms-production] Módulo de fórmulas | 🟥 Alta | Byron | Finalizada |
| [ms-production] Módulo de órdenes de producción | 🟥 Alta | Byron | Finalizada |
| [ms-production] Módulo de lotes | 🟥 Alta | Byron | Finalizada |
| [ms-production] Lógica de caducidad de órdenes | 🟨 Media | Byron | Finalizada |
| [ms-production] Notificación a ms-quality al finalizar lote | 🟥 Alta | Byron | Finalizada |
| [ms-production] Recibir rechazo de lote desde ms-quality | 🟥 Alta | Byron | Finalizada |
| [ms-production] Dockerfile | 🟥 Alta | Byron | Pendiente |

#### Gerson — ms-planning + ms-inventory

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [ms-planning] Scaffold del microservicio con NATS | 🟥 Alta | Gerson | Finalizada |
| [ms-planning] Base de datos | 🟥 Alta | Gerson | Finalizada |
| [ms-planning] Módulo de órdenes de planificación | 🟥 Alta | Gerson | Finalizada |
| [ms-planning] Gestión de órdenes caducadas | 🟨 Media | Gerson | Finalizada |
| [ms-planning] Dockerfile | 🟥 Alta | Gerson | Pendiente |
| [ms-inventory] Scaffold del microservicio con NATS | 🟥 Alta | Gerson | Finalizada |
| [ms-inventory] Base de datos | 🟥 Alta | Gerson | Finalizada |
| [ms-inventory] Módulo de stock | 🟥 Alta | Gerson | Finalizada |
| [ms-inventory] Dockerfile | 🟥 Alta | Gerson | Pendiente |


### Imagen del Tablero — Inicio Sprint 1 (14 feb)

![image](imgs/s1_1.png)
![image](imgs/s1_2.png)
![image](imgs/s1_3.png)
![image](imgs/s1_4.png)
![image](imgs/s1_5.png)


### Imagen del Tablero — Final Sprint 1 (24 feb)

![image](imgs/s1-f1.png)
![image](imgs/s1-f2.png)
![image](imgs/s1-f3.png)
![image](imgs/s1-f4.png)
![image](imgs/s1-f5.png)

---

## 6. Sprint 2 — Frontend e Integración

**Periodo:** 25 feb 2026 — 4 mar 2026 (8 días)  
**Objetivo:** Desarrollar el frontend completo, integrar todos los módulos, desplegar en Kubernetes local y ejecutar pruebas end-to-end.

**Sprint Goal:** *"Sistema completamente integrado con frontend funcional por módulo y desplegado en cluster Kubernetes local"*

### Sprint 2 Backlog

#### Compartidas — Frontend, Integración y DevOps

| Tarea | Prioridad | Responsable | Estado |
|---|---|---|---|
| Configuración NATS en API Gateway — guards y rutas (Proveniente del Sprint 1) | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Configuración de 5 bases de datos PostgreSQL independientes (Proveniente del Sprint 1) | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| docker-compose.yml para desarrollo local (Proveniente del Sprint 1) | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Diagrama de arquitectura del sistema (Proveniente del Sprint 1) | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| [ms-users] Dockerfile (Proveniente del Sprint 1) | 🟥 Alta | Edmy | Finalizada |
| [ms-quality] Dockerfile (Proveniente del Sprint 1) | 🟥 Alta | Edmy | Finalizada |
| [ms-notifications] Dockerfile (Proveniente del Sprint 1) | 🟥 Alta | Edmy, Gerson | Finalizada |
| [ms-production] Dockerfile (Proveniente del Sprint 1) | 🟥 Alta | Byron | Finalizada |
| [ms-planning] Dockerfile (Proveniente del Sprint 1) | 🟥 Alta | Gerson | Finalizada |
| [ms-inventory] Dockerfile (Proveniente del Sprint 1) | 🟥 Alta | Gerson | Finalizada |
| Setup del proyecto frontend | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Frontend — módulo de autenticación y usuarios | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Frontend — validación de roles (ocultar áreas no permitidas) | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Frontend — módulo de Producción | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Frontend — módulo de Control de Calidad | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Frontend — módulo de Planificación | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Frontend — módulo de Inventario y Distribución | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Frontend — módulo de Usuarios (Admin) | 🟨 Media | Byron, Edmy, Gerson | Finalizada |
| Frontend — E-Commerce (catálogo y carrito) | 🟨 Media | Byron, Edmy, Gerson | Finalizada |
| [ms-quality] Liberación de lotes hacia Inventario | 🟥 Alta | Edmy, Gerson | Finalizada |
| [ms-inventory] Módulo de distribución y pedidos | 🟥 Alta | Gerson | Finalizada |
| Notificación bajo stock: Inventario → Planificación | 🟨 Media | Gerson | Finalizada |
| Diagrama de arquitectura del sistema | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Manifiestos Kubernetes — namespace y configuración | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Despliegue de NATS y microservicios en Kubernetes | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| README por microservicio y documentación final | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| Colección Postman o Swagger del API Gateway | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |

### Imagen del Tablero — Inicio Sprint 2 (25 feb)

![image](imgs/s2-1.png)
![image](imgs/s2-2.png)
![image](imgs/s2-3.png)

### Imagen del Tablero — Final Sprint 2 / Entrega (4 mar)

![image](imgs/s2-f1.png)
![image](imgs/s2-f2.png)
![image](imgs/s2-f3.png)


