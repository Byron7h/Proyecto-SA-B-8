# Guia de Implementacion - Observabilidad en ms-inventory

Este documento explica que se implemento en ms-inventory para Fase III, que se cubrio,
como se hizo, como se parece al ejemplo del auxiliar y como verificar que todo funciona.

---

## 1) Que se cubrio

Se cubrieron estos objetivos en el microservicio:

1. Logging estructurado con Winston.
2. Salida JSON pura por stdout para Fluent Bit.
3. Arranque hibrido NATS + HTTP (puerto 9090).
4. Endpoint de metricas en /metrics con PrometheusModule.
5. Excepciones personalizadas de dominio (404 y 400).
6. Filtro global de excepciones para unificar logs/respuestas.
7. Logs en handlers NATS (recibida, exito, error).
8. Logs info en servicios para operaciones exitosas.

---

## 2) Como se hizo

### 2.1 Logger Winston separado

Archivo: src/config/logger.config.ts

- level: process.env.LOG_LEVEL || 'info'
- Console transport:
  - timestamp + errors + json
  - este es el importante para Kubernetes (stdout JSON)
- File transport:
  - logs/app.log
  - formato legible local
- defaultMeta:
  - service: ms-inventory
  - traceId: null

Resultado: cada log sale con estructura consistente para Kibana.

### 2.2 main.ts en modo hibrido

Archivo: src/main.ts

Antes:

- solo createMicroservice(...) y listen() en NATS

Ahora:

- NestFactory.create(...) con WinstonModule.createLogger(...)
- app.connectMicroservice(...) para NATS
- app.startAllMicroservices()
- app.listen(9090)
- ValidationPipe global
- GlobalExceptionFilter global

Resultado:

- no se rompe NATS
- se habilita HTTP para /metrics

### 2.3 PrometheusModule

Archivo: src/ms-inventory.module.ts

Se agrego:

```ts
PrometheusModule.register({
  path: '/metrics',
  defaultMetrics: { enabled: true },
})
```

Resultado: Prometheus puede scrapear metricas base de Node/Nest.

### 2.4 Excepciones y filtro global

Archivos:

- src/exceptions/resource-not-found.exception.ts
- src/exceptions/validation-failed.exception.ts
- src/filters/global-exception.filter.ts

Estrategia:

- servicios lanzan excepciones tipadas
- el filtro decide nivel de log y respuesta uniforme

Resultado:

- menos errores genericos
- trazabilidad mas clara segun severidad

### 2.5 Logs en handlers NATS

Archivo: src/ms-inventory.controller.ts

Se creo un wrapper comun handleNatsRequest(...) para todos los patterns.

Flujo:

- info: Solicitud recibida
- info: Solicitud completada exitosamente
- error + debug: si falla

Resultado: patrones NATS con trazabilidad uniforme.

### 2.6 Logs en servicios

Archivos principales:

- src/services/inventario.service.ts
- src/services/pedido.service.ts
- src/services/carrito.service.ts
- src/payments/payments.service.ts

Se agregaron logs info en operaciones exitosas:

- lote trasladado / inventariado
- pedido creado / enviado / finalizado
- carrito actualizado / checkout
- payment session creada
- webhook procesado
- payment sincronizado/completado

Resultado: se puede reconstruir el flujo funcional en Kibana sin depender solo de errores.

### 2.7 Logs en payments

Archivo: src/payments/payments.controller.ts

Se aplico el mismo patron de trazabilidad usado en el controlador principal:

- info al recibir la solicitud
- info al completar exitosamente
- error + debug si falla

Archivo: src/payments/payments.service.ts

Se agregaron logs info/warn en el flujo de Stripe:

- creacion de payment session
- procesamiento de webhooks
- sincronizacion de pagos desde Stripe
- advertencia si el evento no esta contemplado

Resultado: payments queda integrado a la misma observabilidad del resto del microservicio.

---

## 3) Relacion con el ejemplo del auxiliar

Similitudes con el patron visto en clase:

1. Logger configurado en archivo separado.
2. Uso de niveles por criterio (info, warn, error, debug).
3. Excepciones especificas en lugar de error generico.
4. Filtro global equivalente al RestControllerAdvice.

Diferencia clave intencional:

- El auxiliar mostraba printf para consola.
- Aqui la consola usa json() porque Fluent Bit necesita JSON valido en stdout.

---

## 4) Niveles de logging y donde se usan

### info

Se usa para operaciones exitosas.

Ejemplos reales:

- Lote trasladado a inventario
- Pedido creado
- Checkout completado
- Solicitud NATS completada

### warn

Se usa para condiciones no criticas de negocio (4xx).

Ejemplos:

- recurso no encontrado (404)
- validacion/regla fallida (400)

### error

Se usa para fallos inesperados (5xx) o fallas durante procesamiento.

Ejemplos:

- excepcion no controlada
- error al procesar un pattern NATS

### debug

Se usa para stack trace y detalle tecnico.

Regla:

- visible principalmente en desarrollo (LOG_LEVEL=debug)
- en produccion normalmente queda oculto con level=info

---

## 5) Como correrlo

Desde backend:

1. Instalar dependencias (si no estan):

  npm install

1. Ejecutar ms-inventory:

  npm run start:dev:ms-inventory

1. Probar metricas:

  [http://localhost:9090/metrics](http://localhost:9090/metrics)

---

## 6) Que deberias ver

### 6.1 En consola

Correcto (JSON):

{"timestamp":"2026-04-22T18:00:00.000Z","level":"info","service":"ms-inventory","message":"...","traceId":null}

Incorrecto (texto plano sin estructura):

[Nest] ...
2026-... [INFO]: ...

### 6.2 En /metrics

- texto Prometheus con metricas tipo:

  - process_cpu_user_seconds_total
  - process_resident_memory_bytes
  - nodejs_eventloop_lag_seconds

### 6.3 En Kibana (cuando Persona 1 tenga ELK listo)

- filtrar por service: ms-inventory
- filtrar por level: error o warn
- buscar por traceId cuando exista

---

## 7) Checklist rapido de validacion

- [ ] arranca sin errores con npm run start:dev:ms-inventory
- [ ] logs en consola salen en JSON
- [ ] /metrics responde en 9090
- [ ] handlers NATS registran recibida/exito/error
- [ ] 404/400 se registran como warn
- [ ] 500 se registra como error
