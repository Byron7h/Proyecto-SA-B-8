# 🚀 Guía Rápida - Frontend de Pagos

## 1️⃣ Iniciar la Aplicación

```bash
# Terminal 1: Base de datos
docker-compose up postgres-payments -d

# Terminal 2: Backend
cd backend
npm run start:dev:api

# Terminal 3: ms-payments (en otra terminal en backend/)
npm run start:dev:ms-payments

# Terminal 4: Frontend
cd frontend
npm run dev

# Terminal 5 (Opcional): Escuchar webhooks
stripe listen --forward-to localhost:3004/api/payments/webhook
```

## 2️⃣ Flujo de Uso (Cliente)

### Paso 1: Catálogo
```
Ir a: http://localhost:5173/catalogo
- Ver productos disponibles
- Agregar al carrito
```

### Paso 2: Carrito
```
Ir a: http://localhost:5173/ecommerce/carrito
- Revisar items
- Completar:
  * Nombre
  * NIT
  * Dirección de entrega
- Click: "Ir a Pagar"
```

### Paso 3: Resumen de Pago
```
Ir a: http://localhost:5173/payment
- Revisar total a pagar
- Verificar información de envío
- Click: "Ir a Pagar con Stripe"
```

### Paso 4: Pago con Stripe
```
En: Stripe Checkout (ventana emergente)
- Ingresar tarjeta: 4242 4242 4242 4242
- Ingresar CVC: Cualquier número
- Ingresar fecha: Futuro (12/25)
- Click: "Pagar"
```

### Paso 5: Confirmación
```
Opción A - Pago exitoso:
  Ir a: http://localhost:5173/payment/success
  - Ver confirmación
  - Click: "Ir al Dashboard"

Opción B - Pago cancelado:
  Ir a: http://localhost:5173/payment/cancel
  - Ver mensaje
  - Después de 10s: Vuelve al carrito
```

## 3️⃣ Archivos Principales

### Servicios
```javascript
// Crear sesión de pago
import paymentsApi from '../../api/payments';

const { data } = await paymentsApi.createPaymentSession({
  items: [{name: 'Producto', price: 29.99, quantity: 1}],
  currency: 'USD',
  orderId: 'ORDER-12345',
  customerId: 'user@example.com'
});

window.location.href = data.url; // Ir a Stripe
```

### Componentes
```jsx
// Mostrar estado de pago
<PaymentStatus 
  status="COMPLETED"
  amount={59.98}
  currency="USD"
  orderId="ORDER-12345"
/>
```

### Rutas
```jsx
// En AppRoutes.jsx
/payment              → PaymentCheckout
/payment/success      → PaymentSuccess
/payment/cancel       → PaymentCancel
```

## 4️⃣ Códigos de Referencia

### Carrito → Pago
```javascript
// En EcommerceCart.jsx
const checkout = async () => {
  // Guardar datos
  const paymentData = { items, resumen, ... };
  sessionStorage.setItem('paymentCartData', JSON.stringify(paymentData));
  
  // Ir a pago
  navigate('/payment');
};
```

### PaymentCheckout → Stripe
```javascript
// En PaymentCheckout.jsx
const handleCheckout = async () => {
  const response = await paymentsApi.createCheckoutFromCart(cartData);
  window.location.href = response.data.url; // A Stripe
};
```

### Stripe → Success/Cancel
```javascript
// Stripe redirige automáticamente a:
// - /payment/success?session_id=cs_test_xxxxx
// - /payment/cancel
```

## 5️⃣ Testing

### Pruebas Rápidas
```bash
# Ver si el backend responde
curl http://localhost:3000/api/health

# Ver si ms-payments está activo
curl http://localhost:3004/api/health

# Ver si frontend está activo
curl http://localhost:5173
```

### Tarjetas de Prueba
```
✅ Pago Exitoso
   4242 4242 4242 4242 | Cualquier CVC | Futuro

❌ Pago Rechazado
   4000 0000 0000 0002 | Cualquier CVC | Futuro

⚠️ 3D Secure
   4000 0025 0000 3155 | Cualquier CVC | Futuro
```

## 6️⃣ Troubleshooting Rápido

### "No se pudo obtener la URL de pago"
```bash
# Verificar que ms-payments está corriendo
docker ps | grep ms-payments

# Ver logs
docker logs ms-payments | tail -20
```

### "Carrito vacío"
```bash
# Es normal después de pago exitoso
# Verificar en BD que el pago se registró
SELECT * FROM payments ORDER BY createdAt DESC LIMIT 1;
```

### "Redireccionamiento falla"
```bash
# En backend/.env:
STRIPE_SUCCESS_URL=http://localhost:5173/payment/success
STRIPE_CANCEL_URL=http://localhost:5173/payment/cancel

# Reiniciar:
docker restart ms-payments
```

### "Webhook no funciona"
```bash
# En terminal: stripe listen
stripe listen --forward-to localhost:3004/api/payments/webhook

# Copiar whsec_ y actualizar .env
# Reiniciar ms-payments
```

## 7️⃣ Rutas Completas

```
Públicas (sin login):
  /                     Página inicial
  /login                Login
  /registro             Registro
  /catalogo             Ver productos

Autenticadas:
  /dashboard            Dashboard principal
  /perfil               Perfil de usuario
  /ecommerce/catalogo   Catálogo autenticado
  /ecommerce/carrito    Carrito
  /payment              Resumen de pago
  /payment/success      Pago exitoso
  /payment/cancel       Pago cancelado
  /payment/orders       Historial de pagos
```

## 8️⃣ Monitoreo

### Logs Frontend
```bash
# En navegador: F12 → Console
// Ver errores de API, navegación, etc.
```

### Logs Backend
```bash
# ms-payments
docker logs -f ms-payments

# API Gateway
docker logs -f api-gateway

# PostgreSQL
docker logs -f postgres-payments
```

### Verificar Base de Datos
```bash
# Conectar a PostgreSQL
psql -h localhost -p 5433 -U payments_user -d payments

# Ver pagos registrados
SELECT * FROM payments ORDER BY createdAt DESC LIMIT 10;

# Ver estados
SELECT status, COUNT(*) as cantidad FROM payments GROUP BY status;
```

## 9️⃣ Checklist de Verificación

- [ ] Frontend corriendo en http://localhost:5173
- [ ] Backend corriendo en http://localhost:3000
- [ ] ms-payments corriendo en http://localhost:3004
- [ ] PostgreSQL accesible en localhost:5433
- [ ] Carrito permite agregar productos
- [ ] Botón "Ir a Pagar" funciona
- [ ] Resumen de pago se carga
- [ ] Redirección a Stripe funciona
- [ ] Pago se registra en BD
- [ ] Confirmación se muestra

## 🔟 URLs Útiles

```
Frontend:               http://localhost:5173
Backend API:           http://localhost:3000
ms-payments:           http://localhost:3004
Stripe Dashboard:      https://dashboard.stripe.com
Stripe Testing:        https://stripe.com/docs/testing
PostgreSQL:            localhost:5433
```

## ⚡ Tips Útiles

1. **Limpiar sesión**: `sessionStorage.clear()`
2. **Revisar token**: `localStorage.getItem('pharm_usac_sa_access_token')`
3. **Forzar recarga**: `Ctrl+Shift+R`
4. **DevTools Network**: Ver todas las peticiones API
5. **DevTools Storage**: Ver sessionStorage y localStorage

---

**¿Necesitas ayuda? Revisa los archivos README en cada carpeta.**
