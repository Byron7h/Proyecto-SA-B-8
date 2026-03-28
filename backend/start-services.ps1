# Script para levantar todos los microservicios en paralelo

$backendPath = "C:\Users\girli\OneDrive\Documentos\GitHub\Proyecto-SA-B-8\backend"
Set-Location $backendPath

Write-Host "Iniciando servicios PHARM-USAC..." -ForegroundColor Green
Write-Host "Backend path: $backendPath"
Write-Host ""

# Función auxiliar para crear una nueva ventana de PowerShell y ejecutar comando
function Start-ServiceWindow {
    param(
        [string]$ServiceName,
        [string]$Command
    )
    
    $scriptBlock = {
        param([string]$Path, [string]$Cmd)
        Set-Location $Path
        Write-Host "[$Cmd] Iniciando..." -ForegroundColor Cyan
        Invoke-Expression $Cmd
    }
    
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$backendPath'; Write-Host '[$ServiceName] Iniciando...'; $Command" -WindowStyle Normal
    Start-Sleep -Milliseconds 500
}

# Levantar servicios
Start-ServiceWindow "API-Gateway" "npm run start:dev:api"
Start-ServiceWindow "MS-Users" "npm run start:dev:ms-users"
Start-ServiceWindow "MS-Inventory" "npm run start:dev:ms-inventory"
Start-ServiceWindow "MS-Planning" "npm run start:dev:ms-planning"
Start-ServiceWindow "MS-Quality" "npm run start:dev:ms-quality"
Start-ServiceWindow "MS-Notifications" "npm run start:dev:ms-notifications"

Write-Host ""
Write-Host "✓ Todos los servicios se están iniciando en ventanas separadas" -ForegroundColor Green
Write-Host "✓ API Gateway debería estar disponible en http://localhost:3000" -ForegroundColor Green
Write-Host ""
