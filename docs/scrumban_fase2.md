# Documentación Scrumban — PHARM-USAC.SA (Fase 2)

## Tabla de Contenidos

1. [Metodología — Justificación Scrumban](#1-metodología--justificación-scrumban)
2. [Tablero Kanban](#2-tablero-kanban)
3. [Calendario de Eventos Ágiles](#3-calendario-de-eventos-ágiles)
4. [Sprint 1 — Backend E-Commerce, Tickets, DevOps y Correcciones](#4-sprint-1--backend-e-commerce-tickets-devops-y-correcciones)
5. [Sprint 2 — Integración, Frontend y Despliegue](#5-sprint-2--integración-frontend-y-despliegue)

---

## 1. Metodología — Justificación Scrumban

*(Sin cambios respecto a Fase 1. Ver documento original.)*

---

## 2. Tablero Kanban

> **Tablero del proyecto en ClickUp:** [https://app.clickup.com/9017937199/v/s/90174312957](https://app.clickup.com/9017937199/v/s/90174312957)

### Columnas del Tablero

| Columna | Descripción | Equivalencia |
|---|---|---|
| **Backlog** | Todas las tareas identificadas del proyecto que aún no han sido seleccionadas para un sprint | Product Backlog |
| **Pendiente** | Tareas seleccionadas para el sprint actual, listas para ser tomadas | Sprint Backlog / To Do |
| **En Curso** | Tareas que un integrante está activamente desarrollando | In Progress |
| **Bloqueado** | Tareas que no pueden avanzar por una dependencia externa o impedimento | Blocked |
| **Test** | Tareas completadas pendientes de revisión o prueba (PR abierto) | In Review |
| **Done** | Tareas completadas, revisadas y mergeadas a `develop` | Done |

---

## 3. Calendario de Eventos Ágiles

### Vista General del Calendario

![image](imgs/calendario2.png)

| Fecha | Día | Evento | Sprint |
|---|---|---|---|
| 11 mar | Mié | **Sprint Planning** | Sprint 1 |
| 12 mar | Jue | Daily 1 | Sprint 1 |
| 13 mar | Vie | Daily 2 | Sprint 1 |
| 16 mar | Lun | Daily 3 | Sprint 1 |
| 17 mar | Mar | Daily 4 | Sprint 1 |
| 18 mar | Mié | Daily 5 | Sprint 1 |
| 19 mar | Jue | Daily 6 | Sprint 1 |
| 20 mar | Vie | **Sprint Retrospective + Sprint Planning** | Sprint 1 → Sprint 2 |
| 23 mar | Lun | Daily 7 | Sprint 2 |
| 24 mar | Mar | Daily 8 | Sprint 2 |
| 25 mar | Mié | Daily 9 | Sprint 2 |
| 26 mar | Jue | **Sprint Retrospective + Entrega** | Sprint 2 |

> **Horario de todas las reuniones:** ~9:00 PM (GMT-6, Guatemala)
> **Plataforma:** Google Meet

---

## 4. Sprint 1 — Backend E-Commerce, Tickets, DevOps y Correcciones

**Periodo:** 11 mar 2026 — 20 mar 2026 (10 días)
**Objetivo:** Implementar los microservicios de e-commerce y tickets, realizar las correciones de la Fase 1, configurar el pipeline CI/CD completo y establecer la base del frontend.

### Sprint 1 Backlog

#### Byron — ms-ecommerce (Core) + Permisos para DevOps + Correcciones

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [ms-ecommerce] Scaffold del microservicio con NATS | 🟥 Alta | Byron | Finalizada |
| [ms-ecommerce] Base de datos y ERD | 🟥 Alta | Byron | Finalizada |
| [ms-ecommerce] Catálogo de productos | 🟥 Alta | Byron | Finalizada |
| [ms-ecommerce] Carrito y generación de pedidos | 🟥 Alta | Byron | Finalizada |
| [DevOps] Habilitación de permisos en el clúster y nube | 🟥 Alta | Byron | Finalizada |
| [CORRECCIÓN - ms-production] Selectores en órdenes de producción | 🟥 Alta | Byron | Finalizada |
| [CORRECCIÓN - ms-production] Ligar lotes a órdenes automáticamente | 🟥 Alta | Byron | Finalizada |

#### Wendy — ms-ecommerce (Descuentos, Correcciones y Nuevas Funcionalidades)

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [ms-ecommerce] Descuentos por volumen | 🟨 Media | Vale | Finalizada |
| [ms-ecommerce] Agregar precio del producto | 🟥 Alta | Vale | Finalizada |
| [CORRECCIÓN - ms-inventory] Selectores y filtros del servicio de inventario | 🟥 Alta | Vale | Finalizada |
| [CORRECCIÓN - ms-ecommerce] Flujo de carga del e-commerce | 🟥 Alta | Vale | Finalizada |

#### Edmy — ms-quality (corrección) + ms-tickets

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [CORRECCIÓN - ms-quality] Listar lotes por rol | 🟥 Alta | Edmy | Finalizada |
| [ms-tickets] Scaffold del microservicio con NATS | 🟥 Alta | Edmy | Finalizada |
| [ms-tickets] Base de datos y ERD | 🟥 Alta | Edmy | Finalizada |
| [ms-tickets] Creación y consulta de tickets | 🟥 Alta | Edmy | Finalizada |
| [ms-tickets] Gestión de tickets por roles | 🟥 Alta | Edmy | Finalizada |

#### Gerson — DevOps + CI/CD

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [DevOps] Pipeline CI - Build y Test automático | 🟥 Alta | Gerson | Finalizada |
| [DevOps] Integración de Qodana en el pipeline | 🟥 Alta | Gerson | Finalizada |
| [DevOps] Dockerfiles optimizados para todos los microservicios | 🟥 Alta | Gerson | Finalizada |
| [DevOps] Publicación automática de imágenes en Container Registry | 🟥 Alta | Gerson | Finalizada |

#### Compartidas — Frontend Setup + Correcciones de Documentación

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [Frontend] Setup del proyecto y estructura base | 🟥 Alta | Byron, Edmy, Gerson, | Finalizada |
| [CORRECCIÓN - Docs] Casos de uso por microservicio | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| [CORRECCIÓN - Docs] Diagrama de alto nivel | 🟥 Alta | Byron, Edmy, Gerson | Pendiente |
| [CORRECCIÓN - Docs] Requerimientos funcionales por microservicio | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |

### Imagen del Tablero — Inicio Sprint 1 (11 mar)

![image](imgs/s3-1.png)
![image](imgs/s3-2.png)
![image](imgs/s3-3.png)

### Imagen del Tablero — Final Sprint 1 (20 mar)

![image](imgs/s3-f1.png)
![image](imgs/s3-f2.png)
![image](imgs/s3-f3.png)

---

## 5. Sprint 2 — Integración, Frontend y Despliegue

**Periodo:** 20 mar 2026 — 26 mar 2026 (7 días)
**Objetivo:** Desarrollar el frontend completo de los módulos de Fase 2, integrar e-commerce con inventory en tiempo real, desplegar en Kubernetes en la nube y ejecutar pruebas de integración end-to-end.

**Sprint Goal:** *"Sistema de Fase 2 completamente integrado con frontend funcional para e-commerce y tickets, desplegado en Kubernetes cloud con CI/CD automatizado."*

### Sprint 2 Backlog

#### Byron — ms-ecommerce (Integración y Frontend)

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [ms-ecommerce] Estados del pedido y notificaciones | 🟥 Alta | Byron | Finalizada |
| [ms-ecommerce] Integración con ms-inventory para stock en tiempo real | 🟥 Alta | Byron | Finalizada |
| [Frontend - ms-ecommerce] Tienda y pedidos | 🟥 Alta | Byron | Finalizada |
| [Frontend - ms-production] Órdenes y lotes | 🟥 Alta | Byron | Finalizada |
| [Docs] Diagramas de secuencia | 🟥 Alta | Byron | Finalizada |

#### Wendy — ms-ecommerce (Descuentos, Correcciones y Nuevas Funcionalidades)

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [ms-ecommerce] CronJob para carritos abandonados | 🟨 Media | Vale | Finalizada |
| [ms-inventory] Precio base de productos en inventario | 🟥 Alta | Vale | Finalizada |
| [ms-ecommerce] Buscador de pedidos | 🟨 Media | Vale | Finalizada |

#### Edmy — ms-tickets (Completar) + Frontend

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [ms-tickets] Comentarios e historial | 🟨 Media | Edmy | Finalizada |
| [ms-tickets] Notificaciones automáticas | 🟨 Media | Edmy | Finalizada |
| [Frontend - ms-users] Autenticación y perfil | 🟥 Alta | Edmy | Finalizada |
| [Frontend - ms-users] Gestión de usuarios (Admin) | 🟨 Media | Edmy | Finalizada |
| [Frontend - ms-quality] Control de calidad | 🟥 Alta | Edmy | Finalizada |
| [Frontend - ms-tickets] Sistema de tickets | 🟥 Alta | Edmy | Finalizada |
| [Docs] Casos de uso Tickets | 🟥 Alta | Edmy | Finalizada |

#### Gerson — DevOps Cloud + Frontend

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| [DevOps] Cluster Kubernetes en proveedor cloud | 🟥 Alta | Gerson | Finalizada |
| [DevOps] Manifiestos Kubernetes - Deployments y Services | 🟥 Alta | Gerson | Finalizada |
| [DevOps] ConfigMaps y Secrets en Kubernetes | 🟥 Alta | Gerson | Finalizada |
| [DevOps] Rolling update automático al hacer merge a main | 🟥 Alta | Gerson | Finalizada |
| [DevOps] Separación de entornos dev y prod en Kubernetes | 🟨 Media | Gerson | Finalizada |
| [ms] Pruebas unitarias | 🟥 Alta | Gerson | Finalizada |
| [ms] Pruebas de integracion | 🟥 Alta | Gerson | Finalizada |
| [Docs] README de infraestructura y despliegue Kubernetes | 🟥 Alta | Gerson | Finalizada |
| [Docs] Informe SARIF de Qodana y evidencias del pipeline | 🟥 Alta | Gerson | Finalizada |

#### Compartidas — Integración y Cierre

| Tarea | Prioridad | Responsable | Estado al final del Sprint |
|---|---|---|---|
| Pruebas de integración completa (flujo end-to-end Fase 2) | 🟥 Alta | Byron, Edmy, Gerson, Wendy | Finalizada |
| [Docs] Diagrama de arquitectura actualizado (Fase 2) | 🟥 Alta | Byron, Edmy, Gerson | Finalizada |
| [Docs] Actualización de documentación | 🟨 Media | Byron, Edmy, Gerson | Finalizada |

### Imagen del Tablero — Inicio Sprint 2 (20 mar)

![image](imgs/s4-1.png)
![image](imgs/s4-2.png)
![image](imgs/s4-3.png)
![image](imgs/s4-4.png)
![image](imgs/s4-5.png)

### Imagen del Tablero — Final Sprint 2 / Entrega (26 mar)

![image](imgs/s4-f1.png)
![image](imgs/s4-f2.png)
![image](imgs/s4-f3.png)
![image](imgs/s4-f4.png)
![image](imgs/s4-f5.png)
