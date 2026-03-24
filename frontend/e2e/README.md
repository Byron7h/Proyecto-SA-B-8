# Prueba e2e de Planning con Playwright

## Objetivo

Validar de punta a punta, desde frontend, un flujo principal del microservicio de planificacion:

1. Crear una orden.
2. Modificar esa orden.
3. Enviarla a produccion.
4. Verificar el cambio de estado en la UI.

La prueba vive en:
- frontend/e2e/planning-create-edit.e2e.spec.ts

## Que valida exactamente

La prueba realiza estas validaciones:

1. Login tecnico por API y carga del token en localStorage.
- Evita depender del formulario de login para hacer la prueba mas estable.

2. Creacion de orden desde /planificacion/nueva.
- Llena producto, descripcion, cantidad y fecha de vencimiento.
- Confirma redireccion al listado de planificacion.

3. Verificacion de orden creada.
- Busca una fila en tabla con el producto unico generado para la prueba.

4. Modificacion de orden.
- Entra a editar desde el boton Modificar.
- Cambia producto, descripcion, cantidad y fecha.
- Guarda y vuelve al listado.

5. Envio a produccion.
- Presiona el boton Produccion en la fila editada.
- Confirma el modal.

6. Validacion de cambio de estado.
- Comprueba que la fila contiene el texto Para producir.
- Verifica que ya no aparecen botones Modificar ni Produccion en esa fila.

## Requisitos previos

1. Frontend levantado localmente (por defecto en http://localhost:5173).
2. API Gateway/backend disponible (por defecto en http://localhost:3000).
3. Usuario valido con rol CHIEF_PLANNING o ADMIN.

## Variables de entorno para la e2e

En PowerShell, definir:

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

La prueba debe finalizar en verde con 1 test aprobado, confirmando que el flujo crear -> modificar -> enviar a produccion cambia correctamente el estado en la interfaz.
