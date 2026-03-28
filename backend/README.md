# Backend - PHARM USAC

Carpeta del backend del sistema PHARM-USAC.
Contiene el monorepo NestJS con API Gateway y microservicios conectados por NATS.

## Elementos incluidos

- `apps/api-gateway`: entrada HTTP del sistema.
- `apps/ms-users`: usuarios, auth y roles.
- `apps/ms-planning`: planificacion.
- `apps/ms-production`: produccion.
- `apps/ms-quality`: control de calidad.
- `apps/ms-inventory`: inventario y distribucion.
- `apps/ms-notifications`: correo y notificaciones.

## Requisitos

- Node.js 20+
- npm 10+
- Docker (para NATS)

## Instrucciones de ejecucion

1. Instalar dependencias:

```bash
cd backend
npm install
```

2. Levantar NATS:

```bash
docker run -d --name nats-server -p 4222:4222 -p 8222:8222 nats
```

3. Configurar variables en `backend/.env` (base: `backend/.env.example`).

4. Ejecutar componentes principales:

> Ejecutar estos comandos desde la carpeta `backend/`.

```bash
npm run start:dev:api
npm run start:dev:ms-users
npm run start:dev:ms-planning
npm run start:dev:ms-quality
npm run start:dev:ms-inventory
npm run start:dev:ms-notifications
npx nest start ms-production --watch
```

5. Para ms-production (sin script dedicado), usar:

```bash
npx nest start ms-production --watch
```
