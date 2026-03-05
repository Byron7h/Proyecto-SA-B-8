# Diagramas de Secuencia entre Microservicios

Este documento resume las interacciones **reales detectadas en código** entre microservicios del backend.

## 1) Login de usuario (API Gateway -> ms-users)

**Descripción:** El cliente autentica por HTTP en `api-gateway`; el gateway reenvía por NATS al patrón `users.auth.login` y devuelve el JWT.

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente/Frontend
    participant G as API Gateway
    participant U as ms-users

    C->>G: POST /auth/login
    G->>U: send('users.auth.login', credenciales)
    U-->>G: { accessToken, user }
    G-->>C: 200 OK + JWT
```

## 2) Validación de token y roles en endpoints protegidos

**Descripción:** Para rutas protegidas (ej. producción), el `AuthGuard` del gateway valida el token consultando `ms-users` con `users.auth.validate.token`; luego `RolesGuard` decide acceso.

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente/Frontend
    participant G as API Gateway (Guards)
    participant U as ms-users
    participant P as ms-production

    C->>G: PATCH /production/lotes/:id/finalizar (Bearer JWT)
    G->>U: send('users.auth.validate.token', { token })
    U-->>G: { userId, role }
    alt Rol permitido
        G->>P: send({cmd:'finalizar_lote'}, payload)
        P-->>G: resultado
        G-->>C: 200 OK
    else Rol no permitido
        G-->>C: 403 Forbidden
    end
```

## 3) Alta de usuario con correo de confirmación (ms-users -> ms-notifications)

**Descripción:** Al crear usuario (empleado/cliente), `ms-users` solicita envío de correo a `ms-notifications` usando `notifications.email.send` con plantilla `auth.confirm-email`.

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente/Frontend
    participant G as API Gateway
    participant U as ms-users
    participant N as ms-notifications
    participant SMTP as Servidor SMTP

    C->>G: POST /users/employees
    G->>U: send('users.create.employee', dto)
    U->>N: send('notifications.email.send', templateKey='auth.confirm-email')
    N->>SMTP: sendMail(...)
    SMTP-->>N: aceptado
    N-->>U: { statusCode: 200 }
    U-->>G: usuario creado
    G-->>C: 201 Created
```

## 4) Envío de orden de planificación a producción

**Descripción:** El gateway manda `planning.enviarProduccion` a `ms-planning`; éste cambia estado y emite evento `orden_enviada_a_produccion`, consumido por `ms-production`.

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente/Frontend
    participant G as API Gateway
    participant PL as ms-planning
    participant PR as ms-production

    C->>G: PATCH /planning/:id/enviar-produccion
    G->>PL: send('planning.enviarProduccion', {id, userId})
    PL->>PL: actualiza estado a PARA_PRODUCIR
    PL-->>G: orden actualizada
    PL->>PR: emit('orden_enviada_a_produccion', orden)
    PR->>PR: guardar orden
    G-->>C: 200 OK
```

## 5) Finalización de lote en producción (evento emitido)

**Descripción:** Al finalizar un lote vía gateway, `ms-production` persiste cambios y emite `lote_finalizado` para calidad.

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente/Frontend
    participant G as API Gateway
    participant PR as ms-production
    participant Bus as NATS

    C->>G: PATCH /production/lotes/:id/finalizar
    G->>PR: send({cmd:'finalizar_lote'}, {id, dto})
    PR->>PR: estado='Finalizado'
    PR->>Bus: emit('lote_finalizado', payloadLote)
    PR-->>G: lote finalizado
    G-->>C: 200 OK
```

## 6) Liberación de lote en calidad hacia inventario

**Descripción:** `ms-quality` (análisis) libera lote y emite `inventory.batches.receive`; `ms-inventory` escucha ese evento y traslada el lote al inventario.

```mermaid
sequenceDiagram
    autonumber
    participant Q as ms-quality
    participant I as ms-inventory

    Q->>Q: releaseBatch() valida estado APPROVED
    Q->>I: emit('inventory.batches.receive', lote)
    I->>I: trasladar() y registrar inventario
```

## 7) Rechazo de lote en calidad hacia producción

**Descripción:** Si el análisis en `ms-quality` resulta rechazado, se emite `production.batches.reject.receive` con el motivo.

```mermaid
sequenceDiagram
    autonumber
    participant Q as ms-quality
    participant Bus as NATS
    participant P as ms-production

    Q->>Q: analyzeBatch(decision=REJECTED)
    Q->>Bus: emit('production.batches.reject.receive', {batchId, reason})
    Bus-->>P: evento de rechazo
```


## 8) Notificación de bajo stock (ms-inventory -> ms-notifications)

**Descripción:** Ante bajo stock, `ms-inventory` invoca `notifications.email.send` con plantilla `inventory.low-stock` para alertar por correo.

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente/Servicio
    participant I as ms-inventory
    participant N as ms-notifications
    participant SMTP as Servidor SMTP

    C->>I: send('inventario.notificarStock', {inventarioId, usuarioId, email?})
    I->>I: valida bajo stock
    I->>N: send('notifications.email.send', templateKey='inventory.low-stock')
    N->>SMTP: sendMail(...)
    SMTP-->>N: aceptado
    N-->>I: { statusCode: 200 }
    I-->>C: notificación enviada
```
