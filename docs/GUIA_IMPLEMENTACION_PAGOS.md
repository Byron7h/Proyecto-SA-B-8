# Guía de Implementación - Microservicio de Pagos (ms-payments)

## Resumen

El microservicio de pagos (`ms-payments`) ha sido integrado en el proyecto Proyecto-SA-B-8. Este servicio gestiona pagos a través de la integración con Stripe y se comunica con otros microservicios mediante NATS.

## Estructura Creada

```
backend/
├── apps/
│   ├── ms-payments/                  # Nuevo microservicio de pagos
│   │   ├── src/
│   │   │   ├── config/
│   │   │   │   ├── envs.ts          # Configuración de variables de entorno
│   │   │   │   └── services.ts      # Constantes de servicios
│   │   │   ├── domain/
│   │   │   │   └── entities/
│   │   │   │       └── payment.entity.ts  # Entidad de pago
│   │   │   ├── payments/
│   │   │   │   ├── dto/
│   │   │   │   │   └── payment-session.dto.ts  # DTOs
│   │   │   │   ├── payments.controller.ts
│   │   │   │   ├── payments.service.ts
│   │   │   │   └── payments.module.ts
│   │   │   ├── database/
│   │   │   │   └── database.module.ts  # Configuración de BD
│   │   │   ├── app.module.ts
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   ├── tsconfig.app.json
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── README.md
│   └── api-gateway/
│       └── src/
│           └── payments/             # Nuevo módulo de pagos en API Gateway
│               ├── payments.module.ts
│               ├── payments.controller.ts
│               └── payments.service.ts
└── .env                              # Actualizado con variables de Stripe

DB/
└── payments.sql                       # Script de base de datos

docker-compose.yml                     # Actualizado con ms-payments
```

## Variables de Entorno Requeridas

Añade las siguientes variables a tu archivo `.env`:

```bash
# Stripe Configuration
STRIPE_KEY=sk_test_YOUR_STRIPE_KEY_HERE
STRIPE_SUCCESS_URL=http://localhost:5173/payment/success
STRIPE_CANCEL_URL=http://localhost:5173/payment/cancel
WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET_HERE

# Database Configuration for Payments
DATABASE_URL=postgresql://payments_user:payments_password@localhost:5433/payments
```

## Instalación y Configuración

### 1. Instalar Stripe

```bash
cd backend
npm install stripe
```

### 2. Obtener Credenciales de Stripe

1. Ve a [Stripe Dashboard](https://dashboard.stripe.com)
2. Copia tu clave de API privada (comienza con `sk_test_` o `sk_live_`)
3. Genera un webhook secret desde Settings > Webhooks
4. Actualiza las variables en `.env`

### 3. Ejecutar la Base de Datos

```bash
docker-compose up postgres-payments -d
```

Esto ejecutará el script SQL que crea las tablas necesarias.

### 4. Construir el Proyecto

```bash
cd backend
npm install
npm run build
```

### 5. Ejecutar en Desarrollo

```bash
# Terminal 1: API Gateway
npm run start:dev:api

# Terminal 2: ms-payments
npm run start:dev:ms-payments

# Terminal 3: Otros microservicios
npm run start:dev:ms-inventory
npm run start:dev:ms-planning
# etc...
```

O ejecutar todo con Docker:

```bash
docker-compose up -d
```

## Endpoints Disponibles

### Crear Sesión de Pago

**POST** `/payments/create-session`

Autenticación: Requiere JWT Token

**Body:**
```json
{
  "items": [
    {
      "name": "Producto Premium",
      "price": 99.99,
      "quantity": 2
    }
  ],
  "currency": "USD",
  "orderId": "ORDER-2024-001",
  "customerId": "customer@example.com"
}
```

**Response:**
```json
{
  "id": "cs_test_xxxxx",
  "url": "https://checkout.stripe.com/pay/cs_test_xxxxx",
  "orderId": "ORDER-2024-001"
}
```

### Obtener Estado del Pago

**GET** `/payments/status/:orderId`

Autenticación: Requiere JWT Token

**Response:**
```json
{
  "id": "payment-uuid",
  "orderId": "ORDER-2024-001",
  "amount": 199.98,
  "currency": "USD",
  "status": "COMPLETED",
  "createdAt": "2024-01-15T10:30:00Z",
  "completedAt": "2024-01-15T10:35:00Z"
}
```

### Webhook de Stripe

**POST** `/payments/webhook`

Este endpoint recibe eventos de Stripe. **No requiere autenticación.**

## Mensajes NATS

El microservicio se comunica con otros servicios mediante NATS:

### Mensajes Emitidos (Events)

- **payment.completed**: Se emite cuando un pago se completa exitosamente
- **payment.cancelled**: Se emite cuando se cancela un pago
- **payment.refunded**: Se emite cuando se devuelve un pago

### Mensajes Escuchados (RPC)

- **payment.create**: Crea una sesión de pago
- **payment.status**: Obtiene el estado de un pago

Ejemplo de uso desde otro microservicio:

```typescript
this.client.send('payment.create', {
  items: [...],
  currency: 'USD',
  orderId: 'ORDER-123'
}).subscribe(result => {
  console.log('Payment session:', result);
});
```

## Base de Datos

### Tabla: payments

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| orderId | VARCHAR | ID del pedido (único) |
| customerId | VARCHAR | Email del cliente |
| stripeSessionId | VARCHAR | ID de sesión de Stripe (único) |
| amount | DECIMAL | Monto del pago |
| currency | VARCHAR(3) | Código ISO de moneda |
| status | ENUM | PENDING, COMPLETED, FAILED, CANCELLED, REFUNDED |
| metadata | JSONB | Datos adicionales |
| createdAt | TIMESTAMP | Fecha de creación |
| updatedAt | TIMESTAMP | Fecha de actualización |
| completedAt | TIMESTAMP | Fecha de completación |

### Tabla: payment_events (Auditoria)

Registra todos los eventos relacionados con pagos.

## Configuración de Webhook en Stripe

1. Ve a [Stripe Dashboard](https://dashboard.stripe.com) > Developers > Webhooks
2. Añade un nuevo endpoint: `https://your-domain.com/payments/webhook`
3. Selecciona eventos:
   - `checkout.session.completed`
   - `charge.refunded`
4. Copia el webhook secret y actualiza tu `.env`

## Flujo de Pago Completo

```
1. Cliente inicia compra
   ↓
2. Frontend llama a POST /payments/create-session
   ↓
3. API Gateway → ms-payments
   ↓
4. ms-payments crea sesión en Stripe
   ↓
5. Retorna URL de checkout
   ↓
6. Cliente redirigido a Stripe checkout
   ↓
7. Cliente completa pago
   ↓
8. Stripe emite webhook a /payments/webhook
   ↓
9. ms-payments procesa webhook y emite eventos NATS
   ↓
10. Otros microservicios reciben notificaciones (ms-notifications, ms-inventory, etc.)
   ↓
11. Base de datos se actualiza
```

## Testing

Ejecutar pruebas de integración:

```bash
npm run test:integration:ms-payments
```

## Seguridad

- Los webhooks de Stripe se validan con la firma de Stripe
- Todos los endpoints REST requieren autenticación JWT (excepto webhooks)
- Las credenciales de Stripe están en variables de entorno
- Se usa HTTPS en producción

## Troubleshooting

### El servicio no inicia

1. Verifica que NATS está corriendo: `docker-compose up nats`
2. Verifica las variables de entorno en `.env`
3. Verifica que PostgreSQL está corriendo: `docker-compose up postgres-payments`

### Los webhooks no llegan

1. Verifica el webhook secret en `.env`
2. Verifica en Stripe Dashboard que el endpoint está activo
3. Revisa los logs de Stripe en el dashboard

### Error de conexión a BD

```bash
# Reiniciar la base de datos
docker-compose down postgres-payments
docker-compose up postgres-payments -d
```

## Próximos Pasos

1. Integrar notificaciones de pago en ms-notifications
2. Implementar reintentos de webhooks fallidos
3. Agregar soporte para múltiples métodos de pago
4. Implementar reembolsos parciales
5. Agregar análisis de pagos

## Referencias

- [Stripe API Documentation](https://stripe.com/docs/api)
- [NestJS Microservices](https://docs.nestjs.com/microservices/overview)
- [TypeORM Documentation](https://typeorm.io/)
