# Proyecto-SA-B-8

## Descripción

Proyecto completo de arquitectura de microservicios con pasarela de pago integrada usando Stripe.

## Microservicios Incluidos

- **API Gateway** (puerto 3000): Puerta de entrada para todas las solicitudes
- **ms-users**: Gestión de usuarios y autenticación
- **ms-inventory**: Gestión de inventario y carrito de compras
- **ms-planning**: Planificación y citas
- **ms-production**: Gestión de producción
- **ms-quality**: Control de calidad
- **ms-notifications**: Notificaciones por email
- **ms-payments** (puerto 3004): Pasarela de pago con Stripe (NUEVO)

## Arquitectura

```
┌─────────────┐
│   Frontend  │
│ (Vue/React) │
└──────┬──────┘
       │
       ▼
┌──────────────────┐
│  API Gateway     │
│   (Puerto 3000)  │
└──────┬───────────┘
       │
       ├──────────────────────────────────────┐
       │                                      │
       ▼                                      ▼
   ┌────────────┐                    ┌──────────────┐
   │  NATS Bus  │                    │ PostgreSQL   │
   └────────────┘                    │   Múltiple   │
       │                              └──────────────┘
       ├──── ms-users
       ├──── ms-inventory
       ├──── ms-planning
       ├──── ms-production
       ├──── ms-quality
       ├──── ms-notifications
       └──── ms-payments (Nuevo)
```

## Requisitos Previos

- Node.js 20+
- Docker & Docker Compose
- Cuenta de Stripe (https://stripe.com)

## Instalación

### 1. Clonar el Repositorio

```bash
git clone <repository-url>
cd Proyecto-SA-B-8
```

### 2. Instalar Dependencias

```bash
cd backend
npm install
```

### 3. Configurar Variables de Entorno

```bash
# Copiar el archivo de ejemplo
cp .env.example .env

# Editar .env y añadir tus credenciales de Stripe
```

Credenciales necesarias:
```bash
STRIPE_KEY=sk_test_xxxxx
STRIPE_SUCCESS_URL=http://localhost:5173/payment/success
STRIPE_CANCEL_URL=http://localhost:5173/payment/cancel
WEBHOOK_SECRET=whsec_xxxxx
DATABASE_URL=postgresql://payments_user:payments_password@localhost:5433/payments
```

### 4. Ejecutar con Docker Compose

```bash
docker-compose up -d
```

Esto iniciará:
- API Gateway (3000)
- ms-payments (3004)
- PostgreSQL para pagos (5433)
- NATS (4222)
- Todos los demás microservicios

### 5. Ejecutar en Desarrollo (Sin Docker)

Terminal 1 - API Gateway:
```bash
cd backend
npm run start:dev:api
```

Terminal 2 - ms-payments:
```bash
cd backend
npm run start:dev:ms-payments
```

Terminal 3 - Otros servicios (opcional):
```bash
npm run start:dev:ms-inventory
npm run start:dev:ms-planning
# etc...
```

## Configuración de Stripe

### Obtener Credenciales

1. Ve a [Stripe Dashboard](https://dashboard.stripe.com/apikeys)
2. Copia tu **Secret Key** (comienza con `sk_test_`)
3. Ve a [Webhooks](https://dashboard.stripe.com/webhooks)
4. Crea un nuevo webhook endpoint: `https://tudominio.com/payments/webhook`
5. Copia el **Webhook Secret**

### Configurar Webhook Localmente

Para desarrollo local, usa [ngrok](https://ngrok.com/):

```bash
ngrok http 3000
```

Luego crea el webhook con la URL de ngrok: `https://xxxx.ngrok.io/payments/webhook`

## Uso de la API de Pagos

### Crear Sesión de Pago

```bash
curl -X POST http://localhost:3000/payments/create-session \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {
        "name": "Producto",
        "price": 29.99,
        "quantity": 1
      }
    ],
    "currency": "USD",
    "orderId": "ORDER-123",
    "customerId": "customer@example.com"
  }'
```

### Obtener Estado del Pago

```bash
curl -X GET http://localhost:3000/payments/status/ORDER-123 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Flujo de Pago

```
1. Cliente realiza compra en frontend
2. Frontend llama a POST /payments/create-session
3. API Gateway redirecciona a ms-payments
4. ms-payments crea sesión en Stripe
5. Retorna URL de checkout
6. Cliente redirigido a Stripe Checkout
7. Cliente completa pago en Stripe
8. Stripe envía webhook a /payments/webhook
9. ms-payments procesa webhook y emite eventos NATS
10. Otros servicios reciben notificaciones (inventario, notificaciones, etc.)
```

## Base de Datos

La base de datos para pagos se crea automáticamente con `docker-compose`:

```sql
CREATE TABLE payments (
  id UUID PRIMARY KEY,
  order_id VARCHAR(255) UNIQUE,
  customer_id VARCHAR(255),
  stripe_session_id VARCHAR(255) UNIQUE,
  amount DECIMAL(10,2),
  currency VARCHAR(3),
  status ENUM('PENDING', 'COMPLETED', 'FAILED', 'CANCELLED', 'REFUNDED'),
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  completed_at TIMESTAMP
);
```

## Documentación

- [Guía de Implementación de Pagos](./docs/GUIA_IMPLEMENTACION_PAGOS.md)
- [Arquitectura del Sistema](./docs/Arquitectura_Sistema.md)
- [API Contracts](./docs/contratos_microservicios/)

## Testing

```bash
# Tests unitarios
npm run test

# Tests de integración
npm run test:integration

# Tests de integración con BD
npm run test:integration:db:ms-payments
```

## Estructura del Proyecto

```
.
├── backend/
│   ├── apps/
│   │   ├── api-gateway/      # Puerta de entrada
│   │   ├── ms-users/         # Usuarios
│   │   ├── ms-inventory/     # Inventario
│   │   ├── ms-planning/      # Planificación
│   │   ├── ms-production/    # Producción
│   │   ├── ms-quality/       # Calidad
│   │   ├── ms-notifications/ # Notificaciones
│   │   └── ms-payments/      # Pagos (NUEVO)
│   ├── package.json
│   ├── nest-cli.json
│   ├── tsconfig.json
│   ├── .env
│   └── .env.example
├── frontend/                 # Interfaz de usuario
├── DB/
│   ├── payments.sql         # BD para pagos (NUEVO)
│   └── otros.sql
├── k8s/                      # Configuración Kubernetes
├── docs/
│   ├── GUIA_IMPLEMENTACION_PAGOS.md  # Guía de pagos (NUEVO)
│   └── otros.md
├── docker-compose.yml        # Configuración de servicios
└── README.md
```

## Logs y Debugging

Ver logs de un servicio:
```bash
docker logs -f ms-payments
```

Ver logs de la base de datos:
```bash
docker logs -f postgres-payments
```

## Troubleshooting

### El webhook de Stripe no llega
1. Verifica que ngrok está corriendo y configurado correctamente
2. Verifica el webhook secret en `.env`
3. Revisa los logs en Stripe Dashboard > Events

### Error de conexión a BD
```bash
docker-compose down postgres-payments
docker-compose up postgres-payments -d
```

### Puerto ya en uso
```bash
# Liberar puerto (en Windows PowerShell)
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process -Force
```

## Contribución

1. Crea una rama: `git checkout -b feature/tu-feature`
2. Commit cambios: `git commit -am 'Añade feature'`
3. Push: `git push origin feature/tu-feature`
4. Crea Pull Request

## Licencia

UNLICENSED

## Contacto

Para preguntas o soporte, contacta al equipo de desarrollo.
