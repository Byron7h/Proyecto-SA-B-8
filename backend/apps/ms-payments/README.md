# Payments Microservice

Microservicio encargado de procesar pagos integrado con Stripe.

## Características

- Crear sesiones de pago con Stripe
- Gestionar estados de pagos
- Webhooks de Stripe
- Notificaciones a través de NATS
- Base de datos PostgreSQL

## Puertos

- REST: 3004
- NATS: Configurado a través de variables de entorno

## Variables de Entorno Requeridas

```
PORT=3004
NATS_SERVERS=nats://localhost:4222
DATABASE_URL=postgresql://user:password@host:port/payments
STRIPE_KEY=sk_test_xxxxx
STRIPE_SUCCESS_URL=https://yourdomain.com/success
STRIPE_CANCEL_URL=https://yourdomain.com/cancel
WEBHOOK_SECRET=whsec_xxxxx
NODE_ENV=dev
```

## API Endpoints

### POST /payments/create-session
Crea una sesión de pago con Stripe.

**Body:**
```json
{
  "items": [
    {
      "name": "Producto",
      "price": 29.99,
      "quantity": 1
    }
  ],
  "currency": "USD",
  "orderId": "order-123",
  "customerId": "customer@email.com"
}
```

### GET /payments/status/:orderId
Obtiene el estado de un pago.

**Response:**
```json
{
  "id": "payment-uuid",
  "orderId": "order-123",
  "status": "COMPLETED",
  "amount": 29.99,
  "currency": "USD"
}
```

### POST /payments/webhook
Recibe webhooks de Stripe.
