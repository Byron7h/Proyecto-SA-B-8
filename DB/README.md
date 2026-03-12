# DB - PHARM USAC

Scripts SQL de referencia para los microservicios con persistencia en PostgreSQL.

## Archivos

- `users.sql`
- `planning.sql`
- `inventory.sql`
- `production.sql`

## Instrucciones de ejecucion

### Opcion A: ejecutar con PostgreSQL local (psql)

```bash
psql -h <host> -p <port> -U <user> -d <database> -f DB/users.sql
psql -h <host> -p <port> -U <user> -d <database> -f DB/planning.sql
psql -h <host> -p <port> -U <user> -d <database> -f DB/inventory.sql
psql -h <host> -p <port> -U <user> -d <database> -f DB/production.sql
```

### Opcion B: levantar PostgreSQL en Docker

```bash
docker run -d --name pg-local -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=pharm_db -p 5432:5432 postgres:16
psql -h localhost -p 5432 -U postgres -d pharm_db -f DB/production.sql
```

## Nota

En arquitectura final, cada microservicio debe usar su propia base/instancia aislada.
