```
╔════════════════════════════════════════════════════════════════════════════════╗
║           FLUJO COMPLETO DE PAGOS - SISTEMA INTEGRADO                         ║
╚════════════════════════════════════════════════════════════════════════════════╝

┌─────────────────────────────────────────────────────────────────────────────┐
│                          🛒 CLIENTE / FRONTEND                              │
└─────────────────────────────────────────────────────────────────────────────┘

  1️⃣  CATÁLOGO
      ┌────────────────────────────┐
      │  /catalogo                  │
      │  - Ver productos            │
      │  - Agregar al carrito       │
      └────────────────┬────────────┘
                       │
                       ▼
  2️⃣  CARRITO
      ┌────────────────────────────────────────┐
      │  /ecommerce/carrito                    │
      │  (EcommerceCart.jsx)                   │
      │                                        │
      │  - Items del carrito                  │
      │  - Mostrar totales:                   │
      │    * Subtotal                         │
      │    * Descuento por volumen            │
      │    * Total                            │
      │                                        │
      │  - Formulario:                        │
      │    * Nombre del cliente               │
      │    * NIT                              │
      │    * Dirección de entrega             │
      │                                        │
      │  [Botón: "Ir a Pagar"] ◄──────────┐
      └────────────────┬────────────────────┘  │
                       │                       │
                       │ Click "Ir a Pagar"   │
                       │ checkout()           │
                       ▼                       │
                                              │
      sessionStorage.setItem(               │
        'paymentCartData',                  │
        { items, resumen, cliente... }      │ Validación
      )                                      │ de datos
      navigate('/payment')                   │
                                              │
                       ┌──────────────────────┘
                       ▼
  3️⃣  RESUMEN DE PAGO
      ┌────────────────────────────────────────┐
      │  /payment                              │
      │  (PaymentCheckout.jsx)                 │
      │                                        │
      │  ┌─────────────────────────────────┐  │
      │  │ RESUMEN                         │  │
      │  │ Items de la compra              │  │
      │  │ - Producto 1: Q 29.99 x 2       │  │
      │  │ - Producto 2: Q 50.00 x 1       │  │
      │  │                                 │  │
      │  │ Subtotal:    Q 109.98           │  │
      │  │ Descuento:   Q 10.00            │  │
      │  │ ────────────────────            │  │
      │  │ TOTAL:       Q 99.98            │  │
      │  └─────────────────────────────────┘  │
      │                                        │
      │  ┌─────────────────────────────────┐  │
      │  │ ENVÍO                           │  │
      │  │ Cliente: Juan Pérez             │  │
      │  │ NIT: 1234567-8                  │  │
      │  │ Dir: Calle 1, Ciudad            │  │
      │  └─────────────────────────────────┘  │
      │                                        │
      │  ┌─────────────────────────────────┐  │
      │  │ MÉTODO DE PAGO                  │  │
      │  │ 🔒 Procesado por Stripe         │  │
      │  │                                 │  │
      │  │ [Ir a Pagar con Stripe]         │  │
      │  │ [Volver al Carrito]             │  │
      │  └─────────────────────────────────┘  │
      └────────────────┬────────────────────┘
                       │
                       │ paymentsApi.createCheckoutFromCart()
                       │ POST /api/payments/create-session
                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                     🔒 SERVIDOR / BACKEND                                   │
└─────────────────────────────────────────────────────────────────────────────┘

      ┌──────────────────────────────────┐
      │  API Gateway (:3000)             │
      │  POST /payments/create-session   │
      │                                  │
      │  - Validar JWT token            │
      │  - Validar datos                │
      └───────────┬──────────────────────┘
                  │
                  │ Redirige a ms-payments
                  ▼
      ┌──────────────────────────────────────────┐
      │  ms-payments (:3004)                     │
      │                                          │
      │  PaymentsController                      │
      │  ├─ createPaymentSession()               │
      │  │  ├─ Recibe items, totales            │
      │  │  ├─ Crea sesión en Stripe.js         │
      │  │  ├─ Guarda en BD (status: PENDING)   │
      │  │  └─ Retorna URL de checkout           │
      │  │                                       │
      │  └─ handleWebhook()                      │
      │     ├─ Verifica signature Stripe        │
      │     ├─ Escucha eventos:                  │
      │     │  ├─ checkout.session.completed    │
      │     │  ├─ charge.succeeded              │
      │     │  └─ charge.refunded               │
      │     ├─ Actualiza status a COMPLETED     │
      │     └─ Notifica a otros MS vía NATS     │
      │                                          │
      │  PaymentsService                         │
      │  ├─ Lógica de creación de sesión        │
      │  ├─ Cálculos de montos                  │
      │  └─ Manejo de transacciones             │
      │                                          │
      │  Base de Datos: PostgreSQL               │
      │  Tabla: payments                         │
      │  ├─ id (UUID)                            │
      │  ├─ orderId                              │
      │  ├─ amount                               │
      │  ├─ status                               │
      │  ├─ stripeSessionId                      │
      │  └─ metadata (JSON)                      │
      └───────────┬──────────────────────────────┘
                  │
                  │ Response: { id, url, orderId }
                  ▼
                  
      Response enviada al frontend:
      {
        "id": "cs_test_xxxxxxxxxxxxx",
        "url": "https://checkout.stripe.com/pay/cs_test_xxxxx",
        "orderId": "ORDER-1234567890"
      }

┌─────────────────────────────────────────────────────────────────────────────┐
│                      💳 STRIPE CHECKOUT                                    │
└─────────────────────────────────────────────────────────────────────────────┘

      window.location.href = url
      
      ┌───────────────────────────────────────────┐
      │  Stripe Checkout                          │
      │                                           │
      │  ┌─────────────────────────────────────┐  │
      │  │ Información de Pago                │  │
      │  │                                     │  │
      │  │ Tarjeta: [__________________]      │  │
      │  │ CVC:     [___]  Exp: [___/___]     │  │
      │  │                                     │  │
      │  │ Nombre: [_________________]        │  │
      │  │ Email:  [_________________]        │  │
      │  │                                     │  │
      │  │ Total a Pagar: Q 99.98              │  │
      │  │                                     │  │
      │  │ [PAGAR] [CANCELAR]                  │  │
      │  └─────────────────────────────────────┘  │
      │                                           │
      │  (Usuario ingresa datos y procesa pago)   │
      └───────────────────┬───────────────────────┘
                          │
                ┌─────────┴──────────┐
                │                    │
            SUCCESS              CANCEL
                │                    │
                ▼                    ▼
         Pago Procesado       Usuario Cancela
                │                    │
                │ Stripe             │ Stripe
                │ Notification       │ Notification
                │                    │
                ▼                    ▼

┌─────────────────────────────────────────────────────────────────────────────┐
│                        ✅/❌ RESULTADOS                                     │
└─────────────────────────────────────────────────────────────────────────────┘

  ✅ PAGO EXITOSO
     │
     ├─ Webhook: checkout.session.completed
     │  │
     │  └─ ms-payments actualiza BD:
     │     status = "COMPLETED"
     │     completedAt = now()
     │
     ├─ Redirige a: /payment/success?session_id=cs_test_xxxxx
     │
     └─ PaymentSuccess.jsx muestra:
        ├─ ✓ ¡Pago Completado!
        ├─ Estado: Pagado
        ├─ Sesión: cs_test_xxxxx
        ├─ Próximos pasos
        ├─ [Ir al Dashboard]
        └─ [Seguir comprando]

  ❌ PAGO CANCELADO
     │
     ├─ Usuario cierra Stripe Checkout
     │
     ├─ Redirige a: /payment/cancel
     │
     └─ PaymentCancel.jsx muestra:
        ├─ ⊘ Pago Cancelado
        ├─ Motivos comunes
        ├─ Opciones para reintentar
        ├─ Cuenta regresiva (10s)
        ├─ [Volver al Carrito]
        └─ [Ver Catálogo]

┌─────────────────────────────────────────────────────────────────────────────┐
│                    🔄 FLUJO DE DATOS (Resumen)                              │
└─────────────────────────────────────────────────────────────────────────────┘

  Frontend (React)
      ↓
      │ sessionStorage.paymentCartData
      ↓
  PaymentCheckout.jsx
      ↓
  paymentsApi.createCheckoutFromCart()
      ↓ HTTP POST
  API Gateway (:3000)
      ↓
  ms-payments (:3004)
      ↓
  Stripe.js Library
      ↓
  Base de Datos PostgreSQL
      ↓
  Stripe Webhooks
      ↓
  Actualizar status en BD
      ↓
  Redirigir a resultado (Success/Cancel)

┌─────────────────────────────────────────────────────────────────────────────┐
│                    📋 ESTADOS DEL PAGO                                       │
└─────────────────────────────────────────────────────────────────────────────┘

  PENDING    ⏳  En espera de procesamiento
  COMPLETED  ✅  Pago completado exitosamente
  FAILED     ❌  Pago rechazado / Fallido
  CANCELLED  ⊘   Usuario canceló el pago
  REFUNDED   ↩️   Pago reembolsado

┌─────────────────────────────────────────────────────────────────────────────┐
│                    🔑 ENDPOINTS API UTILIZADOS                              │
└─────────────────────────────────────────────────────────────────────────────┘

  POST /api/payments/create-session
  ├─ Input: { items, currency, orderId, customerId }
  └─ Output: { id, url, orderId }

  GET /api/payments/status/:orderId
  ├─ Input: orderId (URL param)
  └─ Output: { id, orderId, status, amount, ... }

  POST /api/payments/webhook
  ├─ Input: Stripe Event (headers con signature)
  └─ Output: { received: true }

┌─────────────────────────────────────────────────────────────────────────────┐
│                    🎯 TECNOLOGÍAS UTILIZADAS                                │
└─────────────────────────────────────────────────────────────────────────────┘

  Frontend:
  ├─ React 19
  ├─ React Router v7
  ├─ Axios (HTTP client)
  └─ CSS3 (responsive design)

  Backend:
  ├─ NestJS
  ├─ TypeORM
  ├─ PostgreSQL
  ├─ NATS (message broker)
  └─ Stripe SDK

  Pagos:
  ├─ Stripe.js
  ├─ Stripe Checkout
  └─ Webhooks

┌─────────────────────────────────────────────────────────────────────────────┐
│                    ⚠️ NOTAS IMPORTANTES                                      │
└─────────────────────────────────────────────────────────────────────────────┘

  1. SessionStorage se limpia automáticamente después del pago exitoso
  2. Carrito se mantiene en cancelación para reintentar
  3. Token JWT se incluye automáticamente en todos los headers
  4. Stripe valida y procesa los pagos de forma segura
  5. Webhooks actualizan el estado en tiempo real
  6. Base de datos registra todo el historial de pagos

═══════════════════════════════════════════════════════════════════════════════
```

## 📱 Vista Responsiva

El flujo completo está optimizado para:
- ✅ Desktop (1920px+)
- ✅ Tablet (768px - 1024px)
- ✅ Mobile (320px - 767px)

## 🔐 Seguridad

- ✅ HTTPS en producción
- ✅ JWT Authentication
- ✅ Stripe Signature Verification
- ✅ CORS configurado
- ✅ Rate limiting en backend
- ✅ Validación de DTOs

## 📊 Monitoreo

Se puede monitorear:
- Logs de frontend (DevTools)
- Logs de backend (Docker)
- Eventos de Stripe (Dashboard)
- Base de datos (SQL queries)
- Webhooks (Stripe CLI)

═══════════════════════════════════════════════════════════════════════════════
