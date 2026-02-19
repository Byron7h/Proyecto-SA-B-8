# Documentación Scrumban — PHARM-USAC.SA

## Tabla de Contenidos

1. [Metodología — Justificación Scrumban](#1-metodología--justificación-scrumban)
2. [Tablero Kanban](#2-tablero-kanban)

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