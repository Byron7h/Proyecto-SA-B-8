# Postman JSON - Guia de uso

Esta carpeta contiene colecciones Postman (`.postman_collection.json`) separadas por microservicio.

## Archivos incluidos

- `ms-users.postman_collection.json`
- `ms-planning.postman_collection.json`
- `ms-production.postman_collection.json`
- `ms-inventory.postman_collection.json`
- `ms-quality.postman_collection.json`
- `ms-notifications.postman_collection.json`

## Variables usadas en las colecciones

Las colecciones usan estas variables:

- `baseUrl`
- `apiPrefix`
- `token` (solo en colecciones con auth)

Valores sugeridos:

- `baseUrl = http://localhost:3000`
- `apiPrefix = ""` (vacio)

Si en otra rama/entorno si usan prefijo global, entonces cambia a:

- `apiPrefix = /api`

## Que poner en Initial Value y Current Value

En Postman, cuando ves `Initial Value` y `Current Value`, coloca esto:

| Variable | Initial Value | Current Value |
|---|---|---|
| `baseUrl` | `http://localhost:3000` | `http://localhost:3000` |
| `apiPrefix` | `""` | `""` |
| `token` | (vacio) | (vacio al inicio) |

Recomendacion:

- En desarrollo, deja igual `Initial` y `Current` para `baseUrl` y `apiPrefix`.
- Despues de hacer login, pega el JWT en `token` (al menos en `Current Value`).
- Si no quieres guardar el token, dejalo solo en `Current Value`.

## Como importar en Postman

1. Abre Postman.
2. Click en `Import`.
3. Importa **archivo por archivo** (`.postman_collection.json`) usando `Upload Files`.
4. Confirma la importacion.

Si importas una carpeta completa y no aparecen rutas, vuelve a importar cada archivo individualmente.

## Como configurar variables en Postman

Opcion recomendada (por coleccion):

1. Abre una coleccion importada (por ejemplo `MS Production - PHARM USAC`).
2. Click en la pestana `Variables`.
3. Agrega/valida:
   - `baseUrl`
   - `apiPrefix`
   - `token`
4. Guarda la coleccion.

Valores rapidos para pegar:

- `baseUrl`: `http://localhost:3000`
- `apiPrefix`: `""`
- `token`: se llena despues del login

Tambien puedes usar un Environment:

1. `Environments` -> `Create Environment`.
2. Crea las mismas variables (`baseUrl`, `apiPrefix`, `token`).
3. Selecciona ese Environment arriba a la derecha.

En Environment tambien llena `Initial` y `Current` con esos mismos valores.

## Flujo recomendado para probar

1. Inicia backend (API Gateway y microservicios necesarios).
2. En cualquier coleccion, ejecuta `Auth - Login (Auto Token)`.
3. Esta request guarda el token automaticamente en:
  - `Collection Variables` (`token`)
  - `Environment` (`token`) si tienes uno seleccionado.
4. Ejecuta endpoints protegidos (por ejemplo en `ms-production`).

Si prefieres manual, copia `data.accessToken` de la respuesta y pegalo en `token`.

## Si algo falla

### Error 401 Unauthorized

- Verifica que `token` tenga valor.
- Verifica header: `Authorization: Bearer {{token}}`.
- Ejecuta `Auth - Login (Auto Token)` para refrescar token.
- Si aun falla, revisa que tengas Environment seleccionado (si guardas token ahi).

### Error 404 Not Found

- Cambia `apiPrefix`:
  - primero prueba `""`
  - si falla, prueba `/api`
- Verifica que API Gateway esté corriendo en el puerto configurado.

### Error de conexión

- Verifica `baseUrl` y puerto.
- Si no usas `3000`, cambia `baseUrl` (por ejemplo `http://localhost:30080`).

## Nota sobre notifications

En el estado actual del proyecto, `ms-notifications` no expone rutas HTTP directas en `api-gateway`; su integración principal es por NATS.
`ms-quality` sí tiene flujo HTTP en gateway bajo `/quality` y su colección ya incluye endpoints reales.
