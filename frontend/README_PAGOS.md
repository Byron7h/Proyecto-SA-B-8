# Frontend - Microservicio de Pagos

## Descripción

Este frontend integra el microservicio de pagos (`ms-payments`) con Stripe, permitiendo a los usuarios realizar compras de forma segura a través del carrito de compras.

## Estructura de Archivos

```
frontend/src/
├── api/
│   └── payments.js                 # Servicio API para pagos
├── pages/ecommerce/
│   ├── EcommerceCart.jsx          # Carrito (actualizado con integración de pagos)
│   ├── PaymentCheckout.jsx        # Página de resumen de pago
│   ├── PaymentSuccess.jsx         # Página de pago exitoso
│   ├── PaymentCancel.jsx          # Página de pago cancelado
│   └── PaymentOrders.jsx          # Historial de órdenes (opcional)
├── context/
│   └── PaymentContext.jsx         # Contexto para estado de pagos
├── styles/
│   └── payment.css                # Estilos de pagos
└── routes/
    └── AppRoutes.jsx              # Rutas actualizadas con pagos
```

## Variables de Entorno Requeridas

Añade al archivo `.env` del frontend:

```bash
# API Gateway
VITE_API_URL=http://localhost:3000
VITE_API_TIMEOUT=15000

# Stripe (opcional si Stripe carga desde CDN)
VITE_STRIPE_PUBLIC_KEY=pk_test_YOUR_STRIPE_PUBLIC_KEY

# Storage
VITE_AUTH_STORAGE_KEY=pharm_usac_sa_access_token
```

## Flujo de Pago

```
1. Usuario agrega productos al carrito
   ↓
2. Usuario completa información de envío
   ↓
3. Click en "Ir a Pagar"
   ├─ Datos guardados en sessionStorage
   ├─ Redirige a /payment
   ↓
4. Página de Resumen de Pago
   ├─ Muestra items y totales
   ├─ Click en "Ir a Pagar con Stripe"
   ↓
5. Redirige a Stripe Checkout
   ├─ Usuario completa pago
   ├─ Stripe procesa pago
   ↓
6. Stripe redirige a:
   ├─ /payment/success (si pago exitoso)
   │  └─ Muestra confirmación
   │  └─ Limpia sessionStorage
   │
   └─ /payment/cancel (si pago cancelado)
      └─ Muestra mensaje de cancelación
      └─ Contador regresivo a carrito
```

## Componentes

### 1. **PaymentCheckout** (`PaymentCheckout.jsx`)

Página intermedia que:
- Carga datos del carrito desde `sessionStorage`
- Muestra resumen de compra
- Crea sesión de pago en Stripe
- Redirige a Stripe Checkout

**Props**: Ninguna (usa `sessionStorage`)

**Estados**:
- `loading`: Cargando datos
- `processing`: Creando sesión de pago
- `error`: Mensajes de error
- `cartData`: Datos del carrito

### 2. **PaymentSuccess** (`PaymentSuccess.jsx`)

Página de confirmación que:
- Verifica el estado del pago
- Muestra mensaje de éxito
- Proporciona próximos pasos
- Limpia datos de carrito

**Props**: Ninguna (usa URL params)

**Parámetros URL**:
- `session_id`: ID de sesión de Stripe

### 3. **PaymentCancel** (`PaymentCancel.jsx`)

Página de cancelación que:
- Muestra mensaje de cancelación
- Proporciona opciones para reintentar
- Cuenta regresiva automática (10s)
- Mantiene carrito para reintentar

## Servicio API (`payments.js`)

### Métodos Disponibles

#### `createPaymentSession(paymentData)`
Crea una sesión de pago en Stripe.

```javascript
const response = await paymentsApi.createPaymentSession({
  items: [
    { name: 'Producto', price: 29.99, quantity: 2 }
  ],
  currency: 'USD',
  orderId: 'ORDER-12345',
  customerId: 'user@example.com'
});

// Respuesta: { id, url, orderId }
// url: URL para redirigir a Stripe Checkout
```

#### `getPaymentStatus(orderId)`
Obtiene el estado de un pago.

```javascript
const response = await paymentsApi.getPaymentStatus('ORDER-12345');

// Respuesta: { id, orderId, status, amount, ... }
```

#### `createCheckoutFromCart(cartData)`
Helper que prepara datos del carrito para pago.

```javascript
const response = await paymentsApi.createCheckoutFromCart(carrito);
// Mapea automáticamente items y cálculos
```

## Rutas Añadidas

```javascript
// Página de pago
/payment                      [GET] - Resumen de pago
/payment/success             [GET] - Confirmación exitosa
/payment/cancel              [GET] - Cancelación de pago

// Opcional: historial de órdenes
/payment/orders              [GET] - Historial de órdenes
```

## Integración con Carrito

El carrito ha sido actualizado para:

1. **Cambio en función `checkout()`**:
   - Antes: Llamaba directamente a `inventarioApi.checkoutCarrito()`
   - Ahora: Guarda datos en `sessionStorage` y redirige a `/payment`

2. **Texto del botón**:
   - Antes: "Finalizar compra"
   - Ahora: "Ir a Pagar"

3. **Datos almacenados en sessionStorage**:
```javascript
{
  items: [],                    // Items del carrito
  resumen: { subtotal, descuento_total, total },
  nombre_cliente: '',
  nit_cliente: '',
  direccion_entrega: '',
  cliente_email: '',
  pedido_id: 'ORDER-12345'
}
```

## Estilos CSS

Archivo: `payment.css`

**Clases principales**:
- `.payment-page`: Contenedor principal
- `.payment-container`: Grid de resumen + método de pago
- `.payment-summary`: Resumen de compra
- `.payment-result`: Página de resultado (success/cancel)
- `.status-badge`: Badge de estado de pago

**Características**:
- Diseño responsivo (mobile-first)
- Animaciones suaves
- Tema consistente con el proyecto
- Soporte para estados de pago (completado, cancelado, etc.)

## Guía de Uso

### 1. Flujo Normal de Compra

```javascript
// Usuario en carrito
1. Completa información de envío
2. Click "Ir a Pagar"
3. Revisa información
4. Click "Ir a Pagar con Stripe"
5. Completa pago en Stripe
6. Redirige a /payment/success
```

### 2. Cancelación de Pago

```javascript
// Usuario en Stripe Checkout
1. Click "Cancelar" o cerrar sesión
2. Redirige a /payment/cancel
3. Visualiza opciones para reintentar
4. Después de 10s, vuelve a /carrito
```

### 3. Consultar Estado de Pago

```javascript
// Desde cualquier componente
import paymentsApi from '../api/payments';

const status = await paymentsApi.getPaymentStatus('ORDER-12345');
console.log(status); // { status: 'COMPLETED', ... }
```

## Estados de Pago

Los pagos pueden tener los siguientes estados:

| Estado | Descripción |
|--------|-------------|
| `PENDING` | Pago en espera de procesamiento |
| `COMPLETED` | Pago completado exitosamente |
| `FAILED` | Pago rechazado |
| `CANCELLED` | Usuario canceló el pago |
| `REFUNDED` | Pago reembolsado |

## Consideraciones de Seguridad

1. **Datos sensibles en sessionStorage**:
   - Se limpian automáticamente después del pago exitoso
   - Se mantienen en cancelación para reintentar

2. **Tokens de autenticación**:
   - Incluidos automáticamente en todas las peticiones (interceptor)
   - Stripe Checkout es seguro (usa Stripe.js)

3. **Validación**:
   - Frontend valida información de envío
   - Backend valida transacciones de pago

## Testing

### Tarjetas de Prueba en Stripe

```
Número: 4242 4242 4242 4242
CVC: Cualquier valor
Fecha: Futuro (ej: 12/25)

Resultado: Pago exitoso
```

```
Número: 4000 0000 0000 0002
CVC: Cualquier valor
Fecha: Futuro

Resultado: Pago rechazado
```

## Próximas Mejoras

- [ ] Implementar página de historial de órdenes
- [ ] Agregar detalle de orden individual
- [ ] Implementar reembolsos desde frontend
- [ ] Agregar notificaciones por email
- [ ] Soporte para múltiples métodos de pago
- [ ] Guardar tarjetas para pago rápido

## Troubleshooting

### "No se pudo obtener la URL de pago"
- Verificar que el backend esté corriendo
- Verificar variables de entorno de Stripe en el backend
- Revisar logs del ms-payments

### Carrito vacío después de pago
- Es normal, el carrito se limpia después del pago
- Los datos se guardan en la orden de pago en el backend

### Sesión expirada en Stripe
- Stripe mantiene sesiones por un tiempo limitado
- Usuario puede reintentar desde el carrito

## Contacto

Para más información, revisar la documentación del backend en:
- `docs/GUIA_IMPLEMENTACION_PAGOS.md`
- `docs/contratos_microservicios/ms-payments.md`
