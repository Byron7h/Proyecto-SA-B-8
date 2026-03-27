# MS-PRODUCTION - PHARM USAC

Microservicio de gestion de produccion del sistema PHARM-USAC.
No expone HTTP directo: recibe y emite mensajes por NATS.

## Responsabilidad del elemento

- Gestion de formulas (crear, actualizar, inactivar).
- Gestion de lotes (crear, modificar, finalizar, eliminar).
- Gestion de ordenes de produccion recibidas desde ms-planning.
- Registro de logs de actividad por modulo.

## Patrones NATS principales

### Formulas

- `{ cmd: 'create_formula' }`
- `{ cmd: 'get_all_formulas' }`
- `{ cmd: 'get_active_formulas' }`
- `{ cmd: 'get_formula' }`
- `{ cmd: 'update_formula' }`
- `{ cmd: 'delete_formula' }`

### Lotes

- `{ cmd: 'create_lote' }`
- `{ cmd: 'get_visible_lotes' }`
- `{ cmd: 'get_all_lotes' }`
- `{ cmd: 'get_lotes_by_estado' }`
- `{ cmd: 'get_lote' }`
- `{ cmd: 'update_lote' }`
- `{ cmd: 'finalizar_lote' }`
- `{ cmd: 'delete_lote' }`
- Evento emitido al finalizar: `lote_finalizado`

### Ordenes

- Evento recibido: `orden_enviada_a_produccion`
- `{ cmd: 'get_ordenes_produccion' }`
- `{ cmd: 'iniciar_orden_produccion' }`
- `{ cmd: 'finalizar_orden_produccion' }`

### Logs

- `{ cmd: 'get_logs_produccion' }`
- `{ cmd: 'get_logs_by_modulo' }`

## Variables de entorno

Definir en `backend/.env`:

```env
NATS_SERVERS=nats://localhost:4222
DATABASE_URL_PRODUCTION=postgresql://user:password@host:5432/pharm_production_db
```

Nota: algunos modulos del backend usan `DATABASE_URL` y otros `DATABASE_URL_PRODUCTION`; para evitar conflictos, puedes definir ambos apuntando al mismo esquema de Produccion.

## Instrucciones de ejecucion

1. Levantar NATS:

```bash
docker run -d --name nats-server -p 4222:4222 -p 8222:8222 nats
```

2. Instalar dependencias:

```bash
cd backend
npm install
```

3. Ejecutar ms-production en desarrollo:

```bash
npm run start:dev ms-production
```

4. Verificar inicio correcto:

Debe aparecer en consola un mensaje de microservicio iniciado o el log:

```text
Microservicio de Produccion escuchando en NATS...
```

## Instrucciones para actualizar base de datos

Script fuente del esquema:

- `DB/production.sql`

### Opcion A: crear/actualizar esquema con psql

```bash
psql -h <host> -p <port> -U <user> -d <database> -f DB/production.sql
```

### Opcion B: con Docker (PostgreSQL local)

```bash
docker run -d --name pg-production -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=pharm_production_db -p 5432:5432 postgres:16
psql -h localhost -p 5432 -U postgres -d pharm_production_db -f DB/production.sql
```

## ERD del microservicio

- Diagrama: `docs/imgs/production_erd.svg`
- Documento consolidado: `docs/ERD_Microservicios.md`

## Prueba rapida del microservicio

Con NATS y ms-production levantados, ejecutar:

```bash
cd backend
node test-ms-production.js
```
