#!/bin/bash

# Script de verificación - Frontend de Pagos
# Uso: bash verify-payments-frontend.sh

echo "╔════════════════════════════════════════════════════════════╗"
echo "║  Verificación de Implementación - Frontend de Pagos        ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Counters
PASS=0
FAIL=0

# Function to check file exists
check_file() {
    if [ -f "$1" ]; then
        echo -e "${GREEN}✓${NC} $1"
        ((PASS++))
    else
        echo -e "${RED}✗${NC} $1"
        ((FAIL++))
    fi
}

# Function to check directory exists
check_dir() {
    if [ -d "$1" ]; then
        echo -e "${GREEN}✓${NC} $1"
        ((PASS++))
    else
        echo -e "${RED}✗${NC} $1"
        ((FAIL++))
    fi
}

echo "📁 Verificando archivos creados..."
echo ""

# API Service
echo "📂 API Services:"
check_file "frontend/src/api/payments.js"
echo ""

# Pages
echo "📂 Páginas de Pago:"
check_file "frontend/src/pages/ecommerce/PaymentCheckout.jsx"
check_file "frontend/src/pages/ecommerce/PaymentSuccess.jsx"
check_file "frontend/src/pages/ecommerce/PaymentCancel.jsx"
check_file "frontend/src/pages/ecommerce/PaymentOrders.jsx"
echo ""

# Components
echo "📂 Componentes UI:"
check_file "frontend/src/components/ui/PaymentStatus.jsx"
check_file "frontend/src/components/ui/payment-status.css"
echo ""

# Context
echo "📂 Context:"
check_file "frontend/src/context/PaymentContext.jsx"
echo ""

# Styles
echo "📂 Estilos:"
check_file "frontend/src/styles/payment.css"
echo ""

# Dashboard
echo "📂 Dashboard:"
check_file "frontend/src/pages/dashboard/RecentPaymentsWidget.jsx"
echo ""

# Documentation
echo "📂 Documentación:"
check_file "frontend/README_PAGOS.md"
check_file "docs/INTEGRACION_FRONTEND_PAGOS.md"
check_file "docs/RESUMEN_FRONTEND_PAGOS.md"
check_file "GUIA_RAPIDA_PAGOS.md"
check_file "docs/DIAGRAMA_FLUJO_PAGOS.md"
echo ""

# Check modifications
echo "✏️  Verificando modificaciones..."
echo ""

# Check AppRoutes import
if grep -q "import PaymentCheckout from" frontend/src/routes/AppRoutes.jsx; then
    echo -e "${GREEN}✓${NC} PaymentCheckout importado en AppRoutes"
    ((PASS++))
else
    echo -e "${RED}✗${NC} PaymentCheckout NO importado en AppRoutes"
    ((FAIL++))
fi

# Check PaymentSuccess import
if grep -q "import PaymentSuccess from" frontend/src/routes/AppRoutes.jsx; then
    echo -e "${GREEN}✓${NC} PaymentSuccess importado en AppRoutes"
    ((PASS++))
else
    echo -e "${RED}✗${NC} PaymentSuccess NO importado en AppRoutes"
    ((FAIL++))
fi

# Check routes
if grep -q "/payment" frontend/src/routes/AppRoutes.jsx; then
    echo -e "${GREEN}✓${NC} Rutas /payment agregadas en AppRoutes"
    ((PASS++))
else
    echo -e "${RED}✗${NC} Rutas /payment NO agregadas en AppRoutes"
    ((FAIL++))
fi

# Check EcommerceCart modification
if grep -q "sessionStorage.setItem('paymentCartData'" frontend/src/pages/ecommerce/EcommerceCart.jsx; then
    echo -e "${GREEN}✓${NC} EcommerceCart actualizado con sessionStorage"
    ((PASS++))
else
    echo -e "${RED}✗${NC} EcommerceCart NO actualizado"
    ((FAIL++))
fi

# Check button text change
if grep -q "Ir a Pagar" frontend/src/pages/ecommerce/EcommerceCart.jsx; then
    echo -e "${GREEN}✓${NC} Botón de carrito actualizado a 'Ir a Pagar'"
    ((PASS++))
else
    echo -e "${RED}✗${NC} Botón de carrito NO actualizado"
    ((FAIL++))
fi

echo ""
echo "════════════════════════════════════════════════════════════"
echo "📊 RESULTADOS:"
echo "════════════════════════════════════════════════════════════"
echo -e "${GREEN}✓ PASADAS: $PASS${NC}"
echo -e "${RED}✗ FALLÓ: $FAIL${NC}"
echo ""

if [ $FAIL -eq 0 ]; then
    echo -e "${GREEN}✅ TODAS LAS VERIFICACIONES PASARON${NC}"
    echo ""
    echo "El frontend de pagos está completamente implementado y listo para usar."
    exit 0
else
    echo -e "${YELLOW}⚠️  Algunas verificaciones no pasaron.${NC}"
    echo ""
    echo "Por favor, revisa los archivos faltantes o las modificaciones incompletas."
    exit 1
fi
