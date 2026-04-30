# Guía de Integración Frontend - Microservicio de Pagos

## 🚀 Configuración Inicial

### 1. Variables de Entorno (`.env`)

```bash
# API Gateway URL
VITE_API_URL=http://localhost:3000
VITE_API_TIMEOUT=15000

# Autenticación
VITE_AUTH_STORAGE_KEY=pharm_usac_sa_access_token

# Stripe (opcional, si se carga desde CDN)
VITE_STRIPE_PUBLIC_KEY=pk_test_YOUR_PUBLIC_KEY
```

### 2. Variables de Entorno Backend (`.env`)

```bash
# Stripe Configuration
STRIPE_KEY=sk_test_YOUR_STRIPE_KEY_HERE
STRIPE_SUCCESS_URL=http://localhost:5173/payment/success
STRIPE_CANCEL_URL=http://localhost:5173/payment/cancel
WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET_HERE

# Database Configuration for Payments
DATABASE_URL=postgresql://payments_user:payments_password@localhost:5433/payments
```

## 📁 Archivos Creados/Modificados

### Creados:
```
frontend/src/
├── api/payments.js                    ✅ Nuevo
├── pages/ecommerce/
│   ├── PaymentCheckout.jsx           ✅ Nuevo
│   ├── PaymentSuccess.jsx            ✅ Nuevo
│   ├── PaymentCancel.jsx             ✅ Nuevo
│   └── PaymentOrders.jsx             ✅ Nuevo
├── context/PaymentContext.jsx         ✅ Nuevo
└── styles/payment.css                 ✅ Nuevo

frontend/
└── README_PAGOS.md                    ✅ Nuevo
```

### Modificados:
```
frontend/src/
├── pages/ecommerce/
│   └── EcommerceCart.jsx             ✏️ Actualizado (flujo de pago)
└── routes/AppRoutes.jsx              ✏️ Actualizado (nuevas rutas)
```

## 🔄 Flujo de Integración

### Cliente (Frontend):

```
┌─────────────────────────────────────┐
│    Catálogo de Productos             │
└────────────┬────────────────────────┘
             │ Agregar al carrito
             ▼
┌─────────────────────────────────────┐
│    Carrito (EcommerceCart)           │
│  - Items del carrito                 │
│  - Formulario de envío               │
│  - Botón "Ir a Pagar"               │
└────────────┬────────────────────────┘
             │ Completa datos + click pago
             ▼
┌─────────────────────────────────────┐
│    Resumen de Pago (PaymentCheckout) │
│  - Revisa información                │
│  - Click "Ir a Pagar con Stripe"    │
└────────────┬────────────────────────┘
             │ Redirige a Stripe
             ▼
┌─────────────────────────────────────┐
│    Stripe Checkout                   │
│  - Completa tarjeta                  │
│  - Procesa pago                      │
└────────────┬────────────────────────┘
             │ Pago completado
             ▼
       ┌─────┴─────┐
       │            │
   SUCCESS      CANCEL
       │            │
       ▼            ▼
   Success.jsx  Cancel.jsx
```

### Servidor (Backend):

```
┌──────────────────────────────────────────┐
│    API Gateway (:3000)                    │
│  POST /payments/create-session            │
│  GET  /payments/status/:orderId           │
│  POST /payments/webhook                   │
└───────────┬──────────────────────────────┘
            │ Redirige a ms-payments
            ▼
┌──────────────────────────────────────────┐
│    ms-payments (:3004)                   │
│  - Crea sesión Stripe                    │
│  - Gestiona webhooks                     │
│  - Almacena pagos en BD                  │
└───────────┬──────────────────────────────┘
            │ Comunica con otros MS
            ▼
┌──────────────────────────────────────────┐
│    NATS (Message Broker)                 │
│  - payment.create                        │
│  - payment.status                        │
│  - payment.completed                     │
└──────────────────────────────────────────┘
```

## 🔌 Endpoints Utilizados

### Crear Sesión de Pago
```
POST /api/payments/create-session
Content-Type: application/json
Authorization: Bearer {token}

{
  "items": [
    {"name": "Producto", "price": 29.99, "quantity": 2}
  ],
  "currency": "USD",
  "orderId": "ORDER-1234567890",
  "customerId": "user@example.com"
}

Response: 
{
  "id": "cs_test_xxxxx",
  "url": "https://checkout.stripe.com/pay/cs_test_xxxxx",
  "orderId": "ORDER-1234567890"
}
```

### Consultar Estado
```
GET /api/payments/status/ORDER-1234567890
Authorization: Bearer {token}

Response:
{
  "id": "uuid",
  "orderId": "ORDER-1234567890",
  "amount": 59.98,
  "currency": "USD",
  "status": "COMPLETED|PENDING|FAILED|CANCELLED|REFUNDED",
  "createdAt": "2024-01-15T10:30:00Z",
  "completedAt": "2024-01-15T10:35:00Z"
}
```

## 🧪 Testing Local

### 1. Iniciar Backend

```bash
# Terminal 1: PostgreSQL para pagos
docker-compose up postgres-payments -d

# Terminal 2: ms-payments
cd backend
npm run start:dev:ms-payments

# Terminal 3: API Gateway
npm run start:dev:api
```

### 2. Iniciar Frontend

```bash
cd frontend
npm install  # Si es primera vez
npm run dev
```

### 3. Probar Flujo Completo

1. Ir a `http://localhost:5173`
2. Login o crear cuenta
3. Ver catálogo (`/catalogo`)
4. Agregar productos al carrito
5. Ir al carrito (`/ecommerce/carrito`)
6. Completar formulario de envío
7. Click "Ir a Pagar"
8. Revisar información en `/payment`
9. Click "Ir a Pagar con Stripe"
10. Usar tarjeta de prueba: `4242 4242 4242 4242`
11. Debería redirigir a `/payment/success`

### 4. Webhooks (Stripe CLI)

```bash
# Terminal 4: Escuchar webhooks
cd backend
stripe listen --forward-to localhost:3004/api/payments/webhook

# Verás el webhook secret en la terminal
# Actualiza WEBHOOK_SECRET en .env
```

## 🔐 Seguridad

### Validaciones Frontend
- ✅ Información de envío requerida
- ✅ SessionStorage se limpia después del pago
- ✅ Tokens incluidos automáticamente en headers
- ✅ Redireccionamientos validados

### Validaciones Backend
- ✅ JWT verificado en todos los endpoints
- ✅ Stripe signature verificada en webhook
- ✅ Transacciones registradas en BD
- ✅ DTOs con validación automática

## 📊 Base de Datos

### Tabla: payments

```sql
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  orderId VARCHAR NOT NULL,
  customerId VARCHAR,
  stripeSessionId VARCHAR,
  stripePaymentIntentId VARCHAR,
  stripeCustomerId VARCHAR,
  amount DECIMAL(10, 2),
  currency VARCHAR(3),
  status VARCHAR(20),  -- PENDING, COMPLETED, FAILED, CANCELLED, REFUNDED
  metadata JSONB,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completedAt TIMESTAMP,
  
  INDEX idx_orderId (orderId),
  INDEX idx_status (status),
  INDEX idx_stripeSessionId (stripeSessionId)
);
```

## 🐛 Troubleshooting

### Problema: Carrito vacío después de pago

**Causa**: El carrito se limpia intencionalmente después del checkout.

**Solución**: Esto es normal. Los datos se guardan en la orden de pago en el backend.

---

### Problema: "No se pudo obtener la URL de pago"

**Causa**: El backend no está respondiendo correctamente.

**Solución**:
```bash
# Verificar que ms-payments está corriendo
docker ps | grep ms-payments

# Ver logs
docker logs -f ms-payments

# Verificar variables de entorno en .env
grep STRIPE_KEY backend/.env
```

---

### Problema: Redireccionamiento a Stripe no funciona

**Causa**: URL incorrecta en STRIPE_SUCCESS_URL o STRIPE_CANCEL_URL.

**Solución**:
```bash
# En backend/.env
STRIPE_SUCCESS_URL=http://localhost:5173/payment/success
STRIPE_CANCEL_URL=http://localhost:5173/payment/cancel

# Reiniciar ms-payments
docker restart ms-payments
```

---

### Problema: Webhook no se ejecuta

**Causa**: WEBHOOK_SECRET incorrecto o stripe listen no activo.

**Solución**:
```bash
# En terminal de stripe
stripe listen --forward-to localhost:3004/api/payments/webhook

# Copiar secret y actualizar .env
WEBHOOK_SECRET=whsec_copy_from_terminal

# Reiniciar ms-payments
docker restart ms-payments
```

## 📈 Monitoreo

### Ver logs de ms-payments
```bash
docker logs -f ms-payments

# Filtrar errores
docker logs ms-payments 2>&1 | grep -i error
```

### Ver logs de pago en BD
```sql
SELECT * FROM payments ORDER BY createdAt DESC LIMIT 10;
SELECT COUNT(*) as total_pagos, status FROM payments GROUP BY status;
```

### Ver eventos de Stripe
```bash
# Enlistar eventos recientes
stripe events list
```

## ✅ Checklist de Implementación

- [x] Crear servicio API de pagos (`payments.js`)
- [x] Crear página de resumen de pago (`PaymentCheckout.jsx`)
- [x] Crear página de éxito (`PaymentSuccess.jsx`)
- [x] Crear página de cancelación (`PaymentCancel.jsx`)
- [x] Crear contexto de pagos (`PaymentContext.jsx`)
- [x] Crear estilos (`payment.css`)
- [x] Actualizar carrito con flujo de pago
- [x] Agregar rutas en AppRoutes
- [x] Documentación README
- [ ] Implementar historial de órdenes
- [ ] Agregar soporte para múltiples monedas
- [ ] Implementar notificaciones en tiempo real

## 📚 Documentación Relacionada

- [Guía de Implementación Backend](../docs/GUIA_IMPLEMENTACION_PAGOS.md)
- [Contrato de Microservicios](../docs/contratos_microservicios/ms-payments.md)
- [README Frontend](./README.md)

## 🆘 Soporte

Para problemas o preguntas:
1. Revisar logs del frontend (DevTools)
2. Revisar logs del backend (`docker logs`)
3. Verificar variables de entorno
4. Consultar documentación de Stripe
