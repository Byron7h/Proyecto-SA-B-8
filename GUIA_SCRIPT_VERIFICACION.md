# Script de Verificación - Guía Rápida

## ¿Qué es este script?

El archivo `verify-payments-setup.ps1` es un **script de PowerShell** que verifica que todos los archivos y configuraciones del microservicio `ms-payments` fueron creados correctamente.

## Cómo ejecutar el script

### Opción 1: Desde PowerShell (Recomendado)

```powershell
# 1. Abre PowerShell
# 2. Navega a la carpeta del proyecto
cd C:\Users\girli\OneDrive\Documentos\GitHub\Proyecto-SA-B-8

# 3. Ejecuta el script
.\verify-payments-setup.ps1
```

### Opción 2: Desde PowerShell con permisos

Si ves error de permisos (`ExecutionPolicy`):

```powershell
# Permite ejecutar scripts temporalmente
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process

# Luego ejecuta el script
.\verify-payments-setup.ps1
```

### Opción 3: Desde VS Code

1. Abre el archivo `verify-payments-setup.ps1` en VS Code
2. Haz clic en el botón "Run Script" (esquina superior derecha)
3. O presiona `F1` y selecciona "PowerShell: Run"

---

## ¿Qué verifica el script?

El script realiza 7 verificaciones:

### 1. **Estructura de Carpetas** ✓
Verifica que existan todas las carpetas necesarias:
```
ms-payments/
├── src/
├── test/
├── src/config/
├── src/payments/
├── src/database/
└── src/domain/
```

### 2. **Archivos de Configuración** ✓
Verifica que existan:
- `package.json`
- `tsconfig.json`
- `tsconfig.app.json`
- `tsconfig.build.json`
- `Dockerfile`
- `jest.config.js`
- `eslint.config.mjs`

### 3. **Archivos Fuente** ✓
Verifica que existan los 10 archivos TypeScript principales:
- `main.ts`
- `app.module.ts`
- `config/envs.ts`
- `config/services.ts`
- `payments/payments.controller.ts`
- `payments/payments.service.ts`
- `payments/payments.module.ts`
- `payments/dto/payment-session.dto.ts`
- `domain/entities/payment.entity.ts`
- `database/database.module.ts`

### 4. **Cambios en Archivos Principales** ✓
Verifica que se hayan actualizado correctamente:
- `backend/package.json` (stripe agregado)
- `backend/nest-cli.json` (ms-payments agregado)
- `backend/.env` (variables de Stripe)
- `docker-compose.yml` (servicios ms-payments)
- `DB/payments.sql` (script creado)

### 5. **Documentación** ✓
Verifica que existan los 4 archivos de documentación:
- `GUIA_IMPLEMENTACION_PAGOS.md`
- `CHECKLIST_MS_PAYMENTS.md`
- `PASOS_EJECUCION_MS_PAYMENTS.md`
- `RESUMEN_CAMBIOS_MS_PAYMENTS.md`

### 6. **Variables de Entorno** ✓
Verifica que el `.env` contenga:
- `STRIPE_KEY`
- `STRIPE_SUCCESS_URL`
- `STRIPE_CANCEL_URL`
- `WEBHOOK_SECRET`
- `DATABASE_URL`
- `PORT=3004`
- `NODE_ENV=dev`

### 7. **Docker Compose** ✓
Verifica que `docker-compose.yml` contenga:
- Servicio `ms-payments`
- Servicio `postgres-payments`
- Puerto `3004` configurado
- Volumen `postgres_payments_data`

---

## Interpretación de Resultados

### Si ves esto: ✓ VERIFICACIÓN COMPLETADA EXITOSAMENTE

```
════════════════════════════════════════
✓ VERIFICACIÓN COMPLETADA EXITOSAMENTE
════════════════════════════════════════

Todo está configurado correctamente.

Próximos pasos:
1. cd backend
2. npm install
3. npm run build
4. docker-compose up -d

Ver logs: docker logs -f ms-payments
```

**Significa**: Todo está listo. Procede con los pasos 1-4.

---

### Si ves esto: ⚠ HAY ARCHIVOS FALTANTES

```
════════════════════════════════════════
⚠ HAY ARCHIVOS FALTANTES
════════════════════════════════════════

Revisa los errores arriba y verifica que todos los archivos existan.
```

**Significa**: Faltan algunos archivos. Mira los errores (✗) y verifica que existan.

**Solución**: 
- Revisa la sección de errores arriba
- Compara con la estructura esperada en `CHECKLIST_MS_PAYMENTS.md`
- Si falta un archivo, vuelve a crearlo manualmente

---

### Si ves esto: ✗ FALTA: ...

Ejemplo:
```
✗ FALTA: src/payments/payments.service.ts
```

**Significa**: El archivo `payments.service.ts` no existe.

**Solución**:
1. Verifica que la carpeta exista: `backend/apps/ms-payments/src/payments/`
2. Si no existe, créala manualmente o revisa los pasos de creación
3. Si la carpeta existe, el archivo no se creó correctamente

---

### Si ves esto: ⚠ ... NO CONFIGURADO

Ejemplo:
```
⚠ STRIPE_KEY NO CONFIGURADO
```

**Significa**: La variable de entorno no está en el `.env`.

**Solución**:
1. Abre `backend/.env`
2. Añade las variables faltantes:
```bash
STRIPE_KEY=sk_test_xxxxx
STRIPE_SUCCESS_URL=http://localhost:5173/payment/success
STRIPE_CANCEL_URL=http://localhost:5173/payment/cancel
WEBHOOK_SECRET=whsec_xxxxx
DATABASE_URL=postgresql://payments_user:passwords@localhost:5433/payments
PORT=3004
NODE_ENV=dev
```

---

## Pasos Después de la Verificación

Una vez que ✓ VERIFICACIÓN COMPLETADA EXITOSAMENTE:

### Paso 1: Ir a la carpeta backend
```powershell
cd C:\Users\girli\OneDrive\Documentos\GitHub\Proyecto-SA-B-8\backend
```

### Paso 2: Instalar dependencias
```powershell
npm install
```

Este paso puede tardar 2-5 minutos. Espera a que termine.

### Paso 3: Compilar el proyecto
```powershell
npm run build
```

Debería mostrar un mensaje indicando que el build fue exitoso.

### Paso 4: Iniciar Docker Compose
```powershell
# Desde la raíz del proyecto
cd ..
docker-compose up -d
```

Espera ~30 segundos para que inicie todo.

### Paso 5: Verificar logs
```powershell
# Ver logs de ms-payments
docker logs -f ms-payments

# Ver logs de PostgreSQL
docker logs -f postgres-payments

# Ver logs de NATS
docker logs -f nats
```

---

## Solución de Problemas

### Error: "ejecutión de scripts deshabilitada"
```powershell
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process
.\verify-payments-setup.ps1
```

### Error: "no se encontró el script"
Asegúrate de estar en la carpeta correcta:
```powershell
cd C:\Users\girli\OneDrive\Documentos\GitHub\Proyecto-SA-B-8
```

### El script muestra archivos faltantes
1. Compara con la documentación en `docs/CHECKLIST_MS_PAYMENTS.md`
2. Revisa que los archivos se hayan creado en las rutas correctas
3. Si falta un archivo, intenta crear el proyecto nuevamente

---

## Ejecutar el Script Automáticamente

Para ejecutar el script automáticamente cada vez que abres la carpeta:

1. Crea una tarea en Windows Task Scheduler
2. O añade el comando a tu `.vscode/settings.json`:

```json
{
  "terminal.executeInTerminal": true,
  "files.associations": {
    "verify-payments-setup.ps1": "powershell"
  }
}
```

---

## ¿Qué sigue?

Una vez que el script pase todas las verificaciones y Docker esté corriendo:

1. **Obtener credenciales de Stripe**
   - Ve a https://dashboard.stripe.com/apikeys
   - Copia tu clave secreta (sk_test_xxxxx)

2. **Probar la API**
   - Lee `docs/PASOS_EJECUCION_MS_PAYMENTS.md`
   - Sigue los pasos para probar los endpoints

3. **Integración**
   - Los otros microservicios recibirán eventos NATS
   - Configura ms-notifications para enviar notificaciones de pago

---

## Ayuda Rápida

| Problema | Solución |
|----------|----------|
| "Archivos faltantes" | Revisa el checklist y crea los que falten |
| "Variables no configuradas" | Edita backend/.env y añade las variables |
| "Docker no inicia" | Verifica que Docker Desktop esté corriendo |
| "Puerto 3004 en uso" | Cambia PORT=3005 en .env |
| "Conexión a BD rechazada" | Espera a que PostgreSQL inicie (30 seg) |

---

¡Espero que todo funcione! Si tienes dudas, revisa la documentación en la carpeta `docs/`. 📚
