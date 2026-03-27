# Prueba e2e de Planning con Playwright

## Objetivo

Validar de punta a punta, desde frontend, los flujos principales del modulo de planificacion:

1. Flujo de jefe/admin: crear, modificar, enviar a produccion y validar estado.
2. Flujo de permisos: validar que un asistente no accede a rutas exclusivas de jefe.

La prueba vive en:
- frontend/e2e/planning-create-edit.e2e.spec.ts

## Que valida exactamente

La suite realiza estas validaciones:

1. Login tecnico por API y carga del token en localStorage.
- Evita depender del formulario de login para hacer la prueba mas estable.

2. (Jefe/Admin) Creacion de orden desde /planificacion/nueva.
- Llena producto, descripcion, cantidad y fecha de vencimiento.
- Confirma redireccion al listado de planificacion.

3. (Jefe/Admin) Verificacion de orden creada.
- Busca una fila en tabla con el producto unico generado para la prueba.

4. (Jefe/Admin) Modificacion de orden.
- Entra a editar desde el boton Modificar.
- Cambia producto, descripcion, cantidad y fecha.
- Guarda y vuelve al listado.

5. (Jefe/Admin) Envio a produccion.
- Presiona el boton Produccion en la fila editada.
- Confirma el modal.

6. (Jefe/Admin) Validacion de cambio de estado.
- Comprueba que la fila contiene el texto Para producir.
- Verifica que ya no aparecen botones Modificar ni Produccion en esa fila.
- Verifica que la orden aparece en /planificacion/en-produccion.

7. (Asistente) Validacion de permisos por ruta.
- Verifica que no puede entrar a /planificacion, /planificacion/nueva ni /planificacion/:id/editar.

## Requisitos previos

1. Frontend levantado localmente (por defecto en http://localhost:5173).
2. API Gateway/backend disponible (por defecto en http://localhost:3000).
3. Usuario valido con rol CHIEF_PLANNING o ADMIN.

## Variables de entorno para la e2e

La configuracion recomendada es usar un archivo `frontend/.env.test`.

Ejemplo:

~~~env
E2E_USERNAME=tu_usuario
E2E_PASSWORD=tu_password
E2E_ASSISTANT_USERNAME=tu_usuario_asistente
E2E_ASSISTANT_PASSWORD=tu_password_asistente
PW_BASE_URL=http://localhost:5173
PW_API_URL=http://localhost:3000
PW_AUTH_STORAGE_KEY=pharm-users-dev-secret
~~~

Playwright lo carga automaticamente desde `playwright.config.mjs`.

Opcionalmente, si quieres sobreescribir algo en una ejecucion puntual, puedes definir variables en PowerShell:

~~~powershell
$env:E2E_USERNAME="tu_usuario"
$env:E2E_PASSWORD="tu_password"
$env:PW_BASE_URL="http://localhost:5173"
$env:PW_API_URL="http://localhost:3000"
$env:PW_AUTH_STORAGE_KEY="pharm-users-dev-secret"
~~~

Notas:
- PW_AUTH_STORAGE_KEY debe coincidir con la clave usada por el frontend para guardar el token.
- Si usan otro host/puerto, ajusten PW_BASE_URL y PW_API_URL.
- E2E_USERNAME/E2E_PASSWORD deben ser de CHIEF_PLANNING o ADMIN.
- El test de asistente se omite automaticamente si no defines E2E_ASSISTANT_USERNAME/E2E_ASSISTANT_PASSWORD.

## Como correr la prueba

Desde la carpeta frontend:

~~~powershell
npm run test:e2e
~~~

Modo visible (navegador abierto):

~~~powershell
npm run test:e2e:headed
~~~

## Resultado esperado

Resultado esperado segun variables configuradas:

1. Si defines solo usuario jefe/admin:
- 1 test aprobado (flujo principal).
- 1 test omitido (permisos asistente).

2. Si defines ambos usuarios (jefe/admin + asistente):
- 2 tests aprobados.
