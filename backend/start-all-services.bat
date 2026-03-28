@echo off
REM Script para levantar todos los microservicios de PHARM-USAC

cd /d "C:\Users\girli\OneDrive\Documentos\GitHub\Proyecto-SA-B-8\backend"

echo.
echo ========================================
echo    INICIANDO PHARM-USAC BACKEND
echo ========================================
echo.

REM Detener procesos Node previos silenciosamente
taskkill /F /IM node.exe >nul 2>&1

REM Esperar 2 segundos
timeout /t 2 /nobreak

REM Levantar cada servicio en una nueva ventana
echo [1/7] Levantando API Gateway...
start "API-Gateway (3000)" cmd /k "npm run start:dev:api"
timeout /t 3 /nobreak

echo [2/7] Levantando MS-Users...
start "MS-Users" cmd /k "npm run start:dev:ms-users"
timeout /t 3 /nobreak

echo [3/7] Levantando MS-Inventory...
start "MS-Inventory" cmd /k "npm run start:dev:ms-inventory"
timeout /t 3 /nobreak

echo [4/7] Levantando MS-Planning...
start "MS-Planning" cmd /k "npm run start:dev:ms-planning"
timeout /t 3 /nobreak

echo [5/7] Levantando MS-Quality...
start "MS-Quality" cmd /k "npm run start:dev:ms-quality"
timeout /t 3 /nobreak

echo [6/7] Levantando MS-Notifications...
start "MS-Notifications" cmd /k "npm run start:dev:ms-notifications"
timeout /t 3 /nobreak

echo [7/7] Levantando MS-Production...
start "MS-Production" cmd /k "npx nest start ms-production --watch"
timeout /t 2 /nobreak

echo.
echo ========================================
echo    ✓ SERVICIOS EN PROCESO DE INICIO
echo ========================================
echo.
echo Espera 10-15 segundos a que se estabilicen...
echo API Gateway: http://localhost:3000
echo Frontend: http://localhost:5173
echo.
pause
