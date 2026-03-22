# Simple deployment script for development with Kubernetes

param(
    [string]$kubeContext = "default",
    [string]$namespace = "pharmapp",
    [string]$envFile = "backend/.env"
)

Write-Host ""
Write-Host ">> PharmApp Kubernetes Deployment Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Verificar kubectl
Write-Host "[*] Verificando kubectl..." -ForegroundColor Yellow
if (-not (Get-Command kubectl -ErrorAction SilentlyContinue)) {
    Write-Host "[!] kubectl no encontrado" -ForegroundColor Red
    exit 1
}

Write-Host "[+] kubectl encontrado" -ForegroundColor Green

# Verificar .env file
Write-Host ""
Write-Host "[*] Verificando archivo .env..." -ForegroundColor Yellow
if (-not (Test-Path $envFile)) {
    Write-Host "[!] $envFile no encontrado" -ForegroundColor Yellow
    Write-Host "    Copia backend/.env.example a backend/.env" -ForegroundColor Yellow
    Write-Host "    Luego ejecuta este script de nuevo" -ForegroundColor Yellow
    exit 1
}
Write-Host "[+] Archivo .env encontrado" -ForegroundColor Green

# Step 1: Namespace
Write-Host ""
Write-Host "[*] Paso 1: Creando Namespace '$namespace'..." -ForegroundColor Yellow
kubectl apply -f k8s/namespace.yaml
if (-not $?) {
    Write-Host "[!] Error al crear namespace" -ForegroundColor Red
    exit 1
}
Write-Host "[+] Namespace creado" -ForegroundColor Green

# Step 2: Secret
Write-Host ""
Write-Host "[*] Paso 2: Creando Secret desde $envFile..." -ForegroundColor Yellow
kubectl create secret generic app-config `
    --from-env-file=$envFile `
    -n $namespace `
    --dry-run=client -o yaml | kubectl apply -f -

if (-not $?) {
    Write-Host "[!] Error al crear secret" -ForegroundColor Red
    exit 1
}
Write-Host "[+] Secret 'app-config' creado/actualizado" -ForegroundColor Green

# Step 3: ConfigMaps
Write-Host ""
Write-Host "[*] Paso 3: Crear ConfigMaps..." -ForegroundColor Yellow
kubectl apply -f k8s/configmaps/
if (-not $?) {
    Write-Host "[!] Error al crear ConfigMaps" -ForegroundColor Red
    exit 1
}
Write-Host "[+] ConfigMaps creados" -ForegroundColor Green

# Step 4: Services
Write-Host ""
Write-Host "[*] Paso 4: Deployar Services..." -ForegroundColor Yellow
kubectl apply -f k8s/services/
if (-not $?) {
    Write-Host "[!] Error al deploye Services" -ForegroundColor Red
    exit 1
}
Write-Host "[+] Services creados" -ForegroundColor Green

# Step 5: Deployments
Write-Host ""
Write-Host "[*] Paso 5: Deployar Pods..." -ForegroundColor Yellow
kubectl apply -f k8s/deployments/
if (-not $?) {
    Write-Host "[!] Error al deploye Deployments" -ForegroundColor Red
    exit 1
}
Write-Host "[+] Deployments creados" -ForegroundColor Green

# Verificación final
Write-Host ""
Write-Host "[*] Verificando estado..." -ForegroundColor Yellow
Write-Host ""
kubectl get all -n $namespace
Write-Host ""

# Esperar a que los pods estén listos
Write-Host "[*] Esperando que los pods estén listos..." -ForegroundColor Yellow
kubectl wait --for=condition=ready pod --all -n $namespace --timeout=120s 2>&1 | Out-Null

# Abrir port-forwards en ventanas separadas (Docker Desktop en Windows requiere esto)
Write-Host ""
Write-Host "[*] Abriendo tunnels de acceso..." -ForegroundColor Yellow

# Cerrar port-forwards anteriores si existen
Get-Process -Name "kubectl" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like "*port-forward*" } | Stop-Process -Force -ErrorAction SilentlyContinue

Start-Process powershell -ArgumentList "-NoExit", "-Command", "Write-Host 'Frontend tunnel activo en http://localhost:8080 - No cierres esta ventana' -ForegroundColor Green; kubectl port-forward service/frontend 8080:80 -n $namespace" -WindowStyle Minimized

Start-Process powershell -ArgumentList "-NoExit", "-Command", "Write-Host 'API Gateway tunnel activo en http://localhost:3000 - No cierres esta ventana' -ForegroundColor Green; kubectl port-forward service/api-gateway 3000:3000 -n $namespace" -WindowStyle Minimized

Start-Sleep -Seconds 3

# Info de acceso
Write-Host ""
Write-Host "[+] Despliegue completado!" -ForegroundColor Green
Write-Host ""
Write-Host ">> Para acceder a la aplicacion:" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Frontend:    http://localhost:8080" -ForegroundColor White
Write-Host "  API Gateway: http://localhost:3000/api" -ForegroundColor White
Write-Host ""
Write-Host "  IMPORTANTE: Hay 2 ventanas de PowerShell minimizadas en la barra" -ForegroundColor Yellow
Write-Host "  de tareas. NO las cierres o perderas el acceso." -ForegroundColor Yellow
Write-Host ""
Write-Host ">> Ver logs:" -ForegroundColor Cyan
Write-Host "  kubectl logs -f deployment/api-gateway -n $namespace" -ForegroundColor Gray
Write-Host ""
Write-Host ">> Para limpiar todo:" -ForegroundColor Cyan
Write-Host "  kubectl delete namespace $namespace" -ForegroundColor Gray
Write-Host ""
