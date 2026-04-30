#!/usr/bin/env pwsh
# Script de Verificación Rápida - ms-payments
# Ejecutar desde: C:\Users\girli\OneDrive\Documentos\GitHub\Proyecto-SA-B-8

Write-Host "=== VERIFICACIÓN RÁPIDA MS-PAYMENTS ===" -ForegroundColor Cyan

$projectRoot = Get-Location
$backendPath = Join-Path $projectRoot "backend"
$msPaymentsPath = Join-Path $backendPath "apps\ms-payments"

# Función para verificar archivo
function Test-FileExists($path, $name) {
    if (Test-Path $path) {
        Write-Host "✓ $name" -ForegroundColor Green
        return $true
    } else {
        Write-Host "✗ FALTA: $name" -ForegroundColor Red
        return $false
    }
}

Write-Host "`n1. Verificando estructura de carpetas..." -ForegroundColor Yellow

$checks = @(
    @{ Path = $msPaymentsPath; Name = "Carpeta ms-payments" },
    @{ Path = "$msPaymentsPath\src"; Name = "  ├─ src/" },
    @{ Path = "$msPaymentsPath\test"; Name = "  ├─ test/" },
    @{ Path = "$msPaymentsPath\src\config"; Name = "  ├─ src/config/" },
    @{ Path = "$msPaymentsPath\src\payments"; Name = "  ├─ src/payments/" },
    @{ Path = "$msPaymentsPath\src\database"; Name = "  ├─ src/database/" },
    @{ Path = "$msPaymentsPath\src\domain"; Name = "  ├─ src/domain/" }
)

$allExist = $true
foreach ($check in $checks) {
    if (-not (Test-FileExists $check.Path $check.Name)) {
        $allExist = $false
    }
}

Write-Host "`n2. Verificando archivos de configuración..." -ForegroundColor Yellow

$files = @(
    @{ Path = "$msPaymentsPath\package.json"; Name = "package.json" },
    @{ Path = "$msPaymentsPath\tsconfig.json"; Name = "tsconfig.json" },
    @{ Path = "$msPaymentsPath\tsconfig.app.json"; Name = "tsconfig.app.json" },
    @{ Path = "$msPaymentsPath\tsconfig.build.json"; Name = "tsconfig.build.json" },
    @{ Path = "$msPaymentsPath\Dockerfile"; Name = "Dockerfile" },
    @{ Path = "$msPaymentsPath\jest.config.js"; Name = "jest.config.js" },
    @{ Path = "$msPaymentsPath\eslint.config.mjs"; Name = "eslint.config.mjs" }
)

foreach ($file in $files) {
    if (-not (Test-FileExists $file.Path $file.Name)) {
        $allExist = $false
    }
}

Write-Host "`n3. Verificando archivos fuente..." -ForegroundColor Yellow

$sourceFiles = @(
    @{ Path = "$msPaymentsPath\src\main.ts"; Name = "main.ts" },
    @{ Path = "$msPaymentsPath\src\app.module.ts"; Name = "app.module.ts" },
    @{ Path = "$msPaymentsPath\src\config\envs.ts"; Name = "config/envs.ts" },
    @{ Path = "$msPaymentsPath\src\config\services.ts"; Name = "config/services.ts" },
    @{ Path = "$msPaymentsPath\src\payments\payments.controller.ts"; Name = "payments/payments.controller.ts" },
    @{ Path = "$msPaymentsPath\src\payments\payments.service.ts"; Name = "payments/payments.service.ts" },
    @{ Path = "$msPaymentsPath\src\payments\payments.module.ts"; Name = "payments/payments.module.ts" },
    @{ Path = "$msPaymentsPath\src\payments\dto\payment-session.dto.ts"; Name = "payments/dto/payment-session.dto.ts" },
    @{ Path = "$msPaymentsPath\src\domain\entities\payment.entity.ts"; Name = "domain/entities/payment.entity.ts" },
    @{ Path = "$msPaymentsPath\src\database\database.module.ts"; Name = "database/database.module.ts" }
)

foreach ($file in $sourceFiles) {
    if (-not (Test-FileExists $file.Path $file.Name)) {
        $allExist = $false
    }
}

Write-Host "`n4. Verificando cambios en archivos principales..." -ForegroundColor Yellow

$mainFiles = @(
    @{ Path = "$backendPath\package.json"; Name = "backend/package.json (stripe agregado)" },
    @{ Path = "$backendPath\nest-cli.json"; Name = "backend/nest-cli.json (ms-payments agregado)" },
    @{ Path = "$backendPath\.env"; Name = "backend/.env (variables de Stripe)" },
    @{ Path = "$projectRoot\docker-compose.yml"; Name = "docker-compose.yml (ms-payments agregado)" },
    @{ Path = "$projectRoot\DB\payments.sql"; Name = "DB/payments.sql" }
)

foreach ($file in $mainFiles) {
    if (-not (Test-FileExists $file.Path $file.Name)) {
        $allExist = $false
    }
}

Write-Host "`n5. Verificando documentación..." -ForegroundColor Yellow

$docs = @(
    @{ Path = "$projectRoot\docs\GUIA_IMPLEMENTACION_PAGOS.md"; Name = "GUIA_IMPLEMENTACION_PAGOS.md" },
    @{ Path = "$projectRoot\docs\CHECKLIST_MS_PAYMENTS.md"; Name = "CHECKLIST_MS_PAYMENTS.md" },
    @{ Path = "$projectRoot\docs\PASOS_EJECUCION_MS_PAYMENTS.md"; Name = "PASOS_EJECUCION_MS_PAYMENTS.md" },
    @{ Path = "$projectRoot\docs\RESUMEN_CAMBIOS_MS_PAYMENTS.md"; Name = "RESUMEN_CAMBIOS_MS_PAYMENTS.md" }
)

foreach ($doc in $docs) {
    if (-not (Test-FileExists $doc.Path $doc.Name)) {
        $allExist = $false
    }
}

Write-Host "`n6. Verificando variables de entorno..." -ForegroundColor Yellow

$envFile = "$backendPath\.env"
if (Test-Path $envFile) {
    $envContent = Get-Content $envFile -Raw
    
    $envVars = @(
        "STRIPE_KEY",
        "STRIPE_SUCCESS_URL",
        "STRIPE_CANCEL_URL",
        "WEBHOOK_SECRET",
        "DATABASE_URL",
        "PORT=3004",
        "NODE_ENV=dev"
    )
    
    foreach ($var in $envVars) {
        if ($envContent -match $var) {
            Write-Host "✓ $var configurado" -ForegroundColor Green
        } else {
            Write-Host "⚠ $var NO CONFIGURADO" -ForegroundColor Yellow
        }
    }
}

Write-Host "`n7. Verificando docker-compose.yml..." -ForegroundColor Yellow

$dockerFile = "$projectRoot\docker-compose.yml"
if (Test-Path $dockerFile) {
    $dockerContent = Get-Content $dockerFile -Raw
    
    if ($dockerContent -match "ms-payments") {
        Write-Host "✓ Servicio ms-payments agregado" -ForegroundColor Green
    }
    
    if ($dockerContent -match "postgres-payments") {
        Write-Host "✓ Servicio postgres-payments agregado" -ForegroundColor Green
    }
    
    if ($dockerContent -match "PORT.*3004" -or $dockerContent -match "3004:3004") {
        Write-Host "✓ Puerto 3004 configurado" -ForegroundColor Green
    }
    
    if ($dockerContent -match "postgres_payments_data") {
        Write-Host "✓ Volumen para BD configurado" -ForegroundColor Green
    }
}

Write-Host "`n" -ForegroundColor Cyan
if ($allExist) {
    Write-Host "════════════════════════════════════════" -ForegroundColor Green
    Write-Host "✓ VERIFICACIÓN COMPLETADA EXITOSAMENTE" -ForegroundColor Green
    Write-Host "════════════════════════════════════════" -ForegroundColor Green
    Write-Host "`nTodo está configurado correctamente." -ForegroundColor Green
    Write-Host "`nPróximos pasos:" -ForegroundColor Cyan
    Write-Host "1. cd backend"
    Write-Host "2. npm install"
    Write-Host "3. npm run build"
    Write-Host "4. docker-compose up -d"
    Write-Host "`nVer logs: docker logs -f ms-payments" -ForegroundColor Cyan
} else {
    Write-Host "════════════════════════════════════════" -ForegroundColor Red
    Write-Host "⚠ HAY ARCHIVOS FALTANTES" -ForegroundColor Red
    Write-Host "════════════════════════════════════════" -ForegroundColor Red
    Write-Host "`nRevisa los errores arriba y verifica que todos los archivos existan." -ForegroundColor Yellow
}

Write-Host "`n"
