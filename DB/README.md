# DB - PHARM USAC

Scripts SQL de referencia para los microservicios con persistencia en PostgreSQL.

## Archivos

- `users.sql` - Base de datos de usuarios, roles, permisos y sistema de tickets (Fase II)
- `planning.sql` - Base de datos de planificación
- `inventory.sql` - Base de datos de inventario y módulo de e-commerce (Fase II)
- `production.sql` - Base de datos de producción
- `quality.sql` - Base de datos de control de calidad

## Scripts de Reset y Seed

- `users_reset_seed.sql` - (si existe) Reset y datos de prueba para usuarios
- `inventory_reset_seed.sql` - Reset y datos de prueba para inventario
- `production_reset_seed.sql` - Reset y datos de prueba para producción

## Instrucciones de ejecucion

### Opcion A: ejecutar con PostgreSQL local (psql)

Ejecutar cada script en orden, asignatario una base de datos separada por microservicio:

```bash
# Base de datos de Usuarios (incluye tickets Fase II)
psql -h <host> -p <port> -U <user> -d usuarios_db -f DB/users.sql

# Base de datos de Planificación
psql -h <host> -p <port> -U <user> -d planificacion_db -f DB/planning.sql

# Base de datos de Inventario (incluye e-commerce Fase II)
psql -h <host> -p <port> -U <user> -d inventario_db -f DB/inventory.sql

# Base de datos de Producción
psql -h <host> -p <port> -U <user> -d produccion_db -f DB/production.sql

# Base de datos de Calidad
psql -h <host> -p <port> -U <user> -d calidad_db -f DB/quality.sql
```

### Opcion B: levantar PostgreSQL en Docker

```bash
docker run -d --name pg-local -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16

# Conectarse y ejecutar scripts
psql -h localhost -p 5432 -U postgres -f DB/users.sql
psql -h localhost -p 5432 -U postgres -f DB/planning.sql
psql -h localhost -p 5432 -U postgres -f DB/inventory.sql
psql -h localhost -p 5432 -U postgres -f DB/production.sql
psql -h localhost -p 5432 -U postgres -f DB/quality.sql
```

## Nuevas Tablas - Fase II

### Sistema de Tickets (users.sql)
- `tickets` - Tabla principal de tickets
- `ticket_comments` - Comentarios en tickets
- `ticket_history` - Historial de cambios
- `ticket_incident_types` - Tipos de incidencias
- `ticket_incidents` - Definición de incidencias

### Módulo de E-Commerce (inventory.sql)
- `carritos_ecommerce` - Carrito de compras por cliente
- `carrito_items` - Items dentro del carrito de compra
- `tipos_producto` - Categorías de productos
- `descuentos_volumen` - Descuentos por cantidad de compra

## Nota de arquitectura

En arquitectura final, cada microservicio debe usar su propia base/instancia aislada:
- `ms-users` → `usuarios_db` (con tablas de tickets)
- `ms-planning` → `planificacion_db`
- `ms-inventory` → `inventario_db` (con tablas de e-commerce)
- `ms-production` → `produccion_db`
- `ms-quality` → `calidad_db`

Las comunicaciones entre servicios ocurren a través de NATS, NO a través de accesos directos a las bases de datos.
