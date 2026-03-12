# API Gateway - PHARM USAC

API Gateway del sistema PHARM-USAC.
Es el punto unico de entrada HTTP para frontend/consumidores externos y enruta solicitudes a los microservicios por NATS.

## Responsabilidad del elemento

- Exponer rutas HTTP bajo el prefijo `/api`.
- Validar payloads con `ValidationPipe` global.
- Aplicar CORS segun `CORS_ORIGIN`.
- Delegar logica de negocio a `ms-users`, `ms-planning`, `ms-production`, `ms-quality` y `ms-inventory`.

## Modulos expuestos

- `auth` -> `/api/auth`
- `users` -> `/api/users`
- `planning` -> `/api/planning`
- `production` -> `/api/production`
- `quality` -> `/api/quality`
- `inventario` -> `/api/inventario`

## Variables de entorno

Definir en `backend/.env`:

```env
API_GATEWAY_PORT=3000
CORS_ORIGIN=http://localhost:5173
NATS_SERVERS=nats://localhost:4222
JWT_SECRET=pharm-users-dev-secret
```

## Instrucciones de ejecucion

1. Levantar NATS:

```bash
docker run -d --name nats-server -p 4222:4222 -p 8222:8222 nats
```

2. Instalar dependencias del backend:

```bash
cd backend
npm install
```

3. Ejecutar API Gateway en desarrollo:

```bash
npm run start:dev:api
```

4. Verificar disponibilidad:

- Base URL: `http://localhost:3000/api`
- Health simple: `GET http://localhost:3000/api`

## Ejecucion en modo compilado

```bash
cd backend
npm run build
node dist/apps/api-gateway/main
```

## Referencias

- Contratos HTTP/NATS: `docs/contratos_microservicios/api-gateway.md`
- Colecciones de prueba: `docs/contratos_microservicios/postman_json/`
