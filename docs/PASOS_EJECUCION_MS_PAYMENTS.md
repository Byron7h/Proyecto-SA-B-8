# Guía Paso a Paso - Ejecutar ms-payments

## PASO 1: Verificar Estructura

```powershell
# Ir a la carpeta backend
cd c:\Users\girli\OneDrive\Documentos\GitHub\Proyecto-SA-B-8\backend

# Verificar que existe la carpeta ms-payments
ls apps\ms-payments\
```

Debería ver:
- src/
- test/
- Dockerfile
- package.json
- tsconfig*.json

---

## PASO 2: Instalar Dependencias

```powershell
# Ir a la carpeta backend
cd backend

# Instalar todas las dependencias (ya tiene Stripe)
npm install

# Verificar que Stripe se instaló
npm ls stripe
```

Esperado: `stripe@18.2.1`

---

## PASO 3: Compilar el Proyecto

```powershell
# Desde la carpeta backend
npm run build
```

Verificar que NO hay errores de compilación.

Debería ver mensajes como:
```
[Nest] 01/15/2025, 10:30:00 AM - LOG [NestFactory] Starting Nest application...
Building dist/apps/ms-payments...
✓ ms-payments built
```

---

## PASO 4: Verificar la Base de Datos SQL

```powershell
# Verificar que el archivo SQL existe
cat DB\payments.sql
```

Debería mostrar el script SQL con CREATE TABLE.

---

## PASO 5: Iniciar Docker Compose

```powershell
# Desde la raíz del proyecto
cd C:\Users\girli\OneDrive\Documentos\GitHub\Proyecto-SA-B-8

# Iniciar los servicios
docker-compose up -d

# Esperar ~30 segundos para que inicie todo
Start-Sleep -Seconds 30

# Verificar logs
docker logs ms-payments
docker logs postgres-payments
docker logs nats
```

Esperado en logs de ms-payments:
```
[NestMicroservice] Connected to NATS
REST Server running on port 3004
Microservice connected to NATS
```

Esperado en logs de postgres-payments:
```
LOG:  database system is ready to accept connections
```

---

## PASO 6: Verificar Conexión a PostgreSQL

```powershell
# Verificar que PostgreSQL está corriendo
docker ps | Select-String postgres-payments

# Verificar que la tabla fue creada
# Necesitas psql instalado o usar una herramienta SQL
# Opción 1: Si tienes psql instalado
psql -h localhost -U payments_user -d payments -p 5433 -c "\dt"

# Opción 2: Sin psql (verificar logs de docker)
docker logs postgres-payments | Select-String "payments"
```

Esperado:
```
 public | payments         | table | payments_user
 public | payment_events   | table | payments_user
```

---

## PASO 7: Iniciar en Desarrollo (Opcional, sin Docker)

Si quieres ejecutar sin Docker y probar localmente:

### Terminal 1: NATS
```powershell
docker run -d -p 4222:4222 nats:2-alpine
```

### Terminal 2: PostgreSQL (sin Docker)
```powershell
# Necesitas PostgreSQL instalado localmente
# O usa Docker:
docker run -d -p 5433:5432 `
  -e POSTGRES_USER=payments_user `
  -e POSTGRES_PASSWORD=payments_password `
  -e POSTGRES_DB=payments `
  postgres:16-alpine
```

### Terminal 3: ms-payments
```powershell
cd backend
npm run start:dev:ms-payments
```

Esperado:
```
[Nest] 01/15/2025, 10:35:00 AM - LOG [NestFactory] Starting Nest application...
REST Server running on port 3004
Microservice connected to NATS
```

### Terminal 4: API Gateway
```powershell
cd backend
npm run start:dev:api
```

---

## PASO 8: Probar los Endpoints

### 8.1 Obtener Token JWT

Primero necesitas autenticarte en el API Gateway:

```powershell
$email = "user@example.com"
$password = "password123"

$body = @{
    email = $email
    password = $password
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:3000/auth/login" `
  -Method Post `
  -Headers @{"Content-Type" = "application/json"} `
  -Body $body

$token = ($response.Content | ConvertFrom-Json).access_token
echo "Token: $token"
```

### 8.2 Crear Sesión de Pago

```powershell
$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

$paymentData = @{
    items = @(
        @{
            name = "Producto Test"
            price = 99.99
            quantity = 2
        }
    )
    currency = "USD"
    orderId = "ORDER-TEST-001"
    customerId = "customer@example.com"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri "http://localhost:3000/payments/create-session" `
  -Method Post `
  -Headers $headers `
  -Body $paymentData

$response.Content | ConvertFrom-Json
```

Esperado:
```json
{
  "id": "cs_test_xxxxx",
  "url": "https://checkout.stripe.com/pay/cs_test_xxxxx",
  "orderId": "ORDER-TEST-001"
}
```

### 8.3 Obtener Estado de Pago

```powershell
$headers = @{
    "Authorization" = "Bearer $token"
}

$response = Invoke-WebRequest -Uri "http://localhost:3000/payments/status/ORDER-TEST-001" `
  -Method Get `
  -Headers $headers

$response.Content | ConvertFrom-Json
```

Esperado:
```json
{
  "id": "uuid",
  "orderId": "ORDER-TEST-001",
  "status": "PENDING",
  "amount": 199.98,
  "currency": "USD",
  "createdAt": "2024-01-15T10:35:00Z"
}
```

---

## PASO 9: Revisar Logs

```powershell
# Ver logs en tiempo real
docker logs -f ms-payments

# Ver logs de BD
docker logs -f postgres-payments

# Ver logs de NATS
docker logs -f nats

# Ver todos los servicios
docker ps
```

---

## PASO 10: Detener Servicios

```powershell
# Detener todo
docker-compose down

# Detener solo ms-payments
docker-compose down ms-payments

# Ver contenedores detenidos
docker ps -a
```

---

## Solución de Problemas

### Error: "Port 3004 already in use"
```powershell
# Encontrar el proceso
Get-Process | Where-Object { $_.Ports -contains 3004 } | Stop-Process -Force

# O cambiar el puerto en .env
# PORT=3005 (o cualquier puerto libre)
```

### Error: "Cannot connect to NATS"
```powershell
# Verificar que NATS está corriendo
docker ps | Select-String nats

# Si no está, levantarlo
docker-compose up nats -d
```

### Error: "Database connection refused"
```powershell
# Verificar que PostgreSQL está corriendo
docker ps | Select-String postgres-payments

# Ver logs de BD
docker logs postgres-payments

# Si hay error, reiniciar
docker-compose down postgres-payments
docker-compose up postgres-payments -d
```

### Error: "STRIPE_KEY not found"
```powershell
# Verificar que .env tiene la clave
cat .env | Select-String STRIPE_KEY

# Si no está, añadirla (reemplazar con tu clave real):
# STRIPE_KEY=sk_test_xxxxx
```

---

## Verificación Final

Cuando todo esté corriendo, deberías ver:

✓ ms-payments corriendo en puerto 3004
✓ PostgreSQL corriendo en puerto 5433
✓ NATS corriendo en puerto 4222
✓ API Gateway corriendo en puerto 3000
✓ Otros microservicios (inventory, planning, etc.)

```powershell
docker ps
```

Debería mostrar algo como:
```
CONTAINER ID   IMAGE         PORTS                   NAMES
xxxxx          ms-payments   3004/tcp                ms-payments
xxxxx          postgres      5433->5432/tcp          postgres-payments
xxxxx          nats          4222/tcp                nats
xxxxx          api-gateway   3000/tcp                api-gateway
...
```

¡Listo! Tu microservicio de pagos está correctamente configurado.
