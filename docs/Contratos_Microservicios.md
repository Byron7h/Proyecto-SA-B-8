# Contratos de API - PHARM-USAC.SA

---

## Información General

**Base URL:** `http://localhost:30080/api`  
**Autenticación:** Bearer Token (JWT)  
**Content-Type:** application/json

---

## MS-Users (Auth)

### 1. Registrar Empleado

**Endpoint:** `POST /api/auth/register/employee`  
**Auth:** Bearer Token (Rol: ADMIN)  
**Descripción:** Crea un nuevo empleado interno

**Request Body:**
```json
{
  "firstName": "Juan",
  "lastName": "Pérez",
  "dpi": "1234567890101",
  "email": "juan.perez@pharm.com",
  "phone": "12345678",
  "address": "Ciudad de Guatemala",
  "role": "SUPERVISOR_PRODUCTION"
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Empleado creado exitosamente",
  "data": {
    "id": 1,
    "username": "juan.perez",
    "email": "juan.perez@pharm.com",
    "status": "PENDING",
    "createdAt": "2026-02-15T10:30:00Z"
  }
}
```

**Response 400:**
```json
{
  "success": false,
  "message": "El correo ya está registrado",
  "errors": [
    {
      "field": "email",
      "message": "Este correo ya existe en el sistema"
    }
  ]
}
```

---

### 2. Login

**Endpoint:** `POST /api/auth/login`  
**Auth:** Ninguna  
**Descripción:** Autentica un usuario y retorna JWT

**Request Body:**
```json
{
  "username": "juan.perez",
  "password": "SecureP@ss123"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "tokenType": "Bearer",
    "expiresIn": 86400,
    "user": {
      "id": 1,
      "username": "juan.perez",
      "email": "juan.perez@pharm.com",
      "roles": ["SUPERVISOR_PRODUCTION"]
    }
  }
}
```

**Response 401:**
```json
{
  "success": false,
  "message": "Credenciales inválidas"
}
```

---

### 3. Obtener Perfil

**Endpoint:** `GET /api/users/profile`  
**Auth:** Bearer Token  
**Descripción:** Obtiene el perfil del usuario autenticado

**Headers:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "username": "juan.perez",
    "email": "juan.perez@pharm.com",
    "firstName": "Juan",
    "lastName": "Pérez",
    "phone": "12345678",
    "address": "Ciudad de Guatemala",
    "roles": ["SUPERVISOR_PRODUCTION"],
    "status": "ACTIVE",
    "emailVerified": true
  }
}
```

---

### 4. Listar Usuarios

**Endpoint:** `GET /api/users`  
**Auth:** Bearer Token (Rol: ADMIN)  
**Descripción:** Lista todos los usuarios con filtros

**Query Params:**
- `status` (opcional): ACTIVE | INACTIVE | PENDING
- `role` (opcional): Nombre del rol
- `search` (opcional): Búsqueda por nombre o email

**Ejemplo:** `GET /api/users?status=ACTIVE&role=SUPERVISOR_PRODUCTION`

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "username": "juan.perez",
      "email": "juan.perez@pharm.com",
      "firstName": "Juan",
      "lastName": "Pérez",
      "roles": ["SUPERVISOR_PRODUCTION"],
      "status": "ACTIVE",
      "createdAt": "2026-02-15T10:30:00Z"
    }
  ],
  "meta": {
    "total": 1,
    "page": 1,
    "limit": 20
  }
}
```

---

## 🏭 MS-Production

### 1. Listar Órdenes de Producción

**Endpoint:** `GET /api/production/orders`  
**Auth:** Bearer Token (Rol: SUPERVISOR_PRODUCTION)  
**Descripción:** Lista órdenes en estado "Para producir"

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "orderNumber": "PLN-001-2026",
      "description": "Producción mensual de Paracetamol",
      "productName": "Paracetamol 500mg",
      "status": "RECEIVED",
      "expiresAt": "2026-03-01T23:59:59Z",
      "isExpiring": true,
      "createdAt": "2026-02-10T08:00:00Z"
    }
  ]
}
```

---

### 2. Iniciar Orden

**Endpoint:** `PUT /api/production/orders/:id/start`  
**Auth:** Bearer Token (Rol: SUPERVISOR_PRODUCTION)  
**Descripción:** Cambia estado de orden a "Produciendo"

**Path Params:**
- `id`: ID de la orden

**Response 200:**
```json
{
  "success": true,
  "message": "Orden iniciada exitosamente",
  "data": {
    "id": 1,
    "orderNumber": "PLN-001-2026",
    "status": "IN_PROGRESS",
    "startedAt": "2026-02-15T14:00:00Z"
  }
}
```

---

### 3. Crear Lote

**Endpoint:** `POST /api/production/batches`  
**Auth:** Bearer Token (Rol: ASSISTANT_PRODUCTION)  
**Descripción:** Crea un nuevo lote de producción

**Request Body:**
```json
{
  "productionOrderId": 1,
  "formulaId": 5,
  "productName": "Paracetamol 500mg",
  "quantity": 1000,
  "unit": "UNIDADES",
  "batchType": "TABLETAS",
  "expirationDate": "2028-02-15"
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Lote creado exitosamente",
  "data": {
    "id": 1,
    "batchNumber": "AFC-001-2026",
    "productName": "Paracetamol 500mg",
    "quantity": 1000,
    "status": "CREATED",
    "expirationDate": "2028-02-15",
    "createdAt": "2026-02-15T14:30:00Z"
  }
}
```

---

### 4. Finalizar Lote

**Endpoint:** `PUT /api/production/batches/:id/finish`  
**Auth:** Bearer Token (Rol: SUPERVISOR_PRODUCTION)  
**Descripción:** Finaliza un lote y notifica a Quality

**Path Params:**
- `id`: ID del lote

**Request Body:**
```json
{
  "notes": "Lote producido sin incidencias"
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Lote finalizado y enviado a Control de Calidad",
  "data": {
    "id": 1,
    "batchNumber": "AFC-001-2026",
    "status": "FINISHED",
    "finishedAt": "2026-02-15T18:00:00Z"
  }
}
```

---

### 5. Crear Fórmula

**Endpoint:** `POST /api/production/formulas`  
**Auth:** Bearer Token (Rol: SUPERVISOR_PRODUCTION)  
**Descripción:** Crea una nueva fórmula farmacéutica

**Request Body:**
```json
{
  "name": "Paracetamol Base",
  "code": "AFC",
  "compounds": [
    {
      "name": "Paracetamol",
      "quantity": 500,
      "unit": "mg"
    },
    {
      "name": "Excipiente",
      "quantity": 100,
      "unit": "mg"
    }
  ],
  "status": "ACTIVE"
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Fórmula creada exitosamente",
  "data": {
    "id": 5,
    "name": "Paracetamol Base",
    "code": "AFC",
    "status": "ACTIVE",
    "createdAt": "2026-02-15T09:00:00Z"
  }
}
```

---

## MS-Quality

### 1. Listar Lotes para Análisis

**Endpoint:** `GET /api/quality/batches`  
**Auth:** Bearer Token (Rol: SUPERVISOR_QC, OPERATOR_QC)  
**Descripción:** Lista lotes pendientes de análisis

**Query Params:**
- `status` (opcional): PENDING | ANALYZING | APPROVED | REJECTED

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "batchNumber": "AFC-001-2026",
      "productName": "Paracetamol 500mg",
      "status": "PENDING",
      "receivedAt": "2026-02-15T18:05:00Z",
      "assignedTo": null
    }
  ]
}
```

---

### 2. Asignar Análisis

**Endpoint:** `POST /api/quality/batches/:id/assign`  
**Auth:** Bearer Token (Rol: SUPERVISOR_QC)  
**Descripción:** Asigna un lote a un operador

**Path Params:**
- `id`: ID del batch reference

**Request Body:**
```json
{
  "operatorId": 10
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Lote asignado exitosamente",
  "data": {
    "id": 1,
    "batchNumber": "AFC-001-2026",
    "status": "ANALYZING",
    "assignedTo": 10,
    "assignedAt": "2026-02-16T08:00:00Z"
  }
}
```

---

### 3. Analizar Lote (Aprobar/Rechazar)

**Endpoint:** `PUT /api/quality/batches/:id/analyze`  
**Auth:** Bearer Token (Rol: OPERATOR_QC)  
**Descripción:** Aprueba o rechaza un lote

**Request Body:**
```json
{
  "decision": "APPROVED",
  "comments": "Lote cumple con todos los parámetros de calidad",
  "results": {
    "pH": 6.8,
    "pureza": 99.5,
    "contaminantes": "No detectados"
  }
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Análisis registrado exitosamente",
  "data": {
    "id": 1,
    "batchNumber": "AFC-001-2026",
    "status": "APPROVED",
    "decision": "APPROVED",
    "analyzedAt": "2026-02-16T10:30:00Z"
  }
}
```

---

### 4. Liberar Lote

**Endpoint:** `PUT /api/quality/batches/:id/release`  
**Auth:** Bearer Token (Rol: SUPERVISOR_QC)  
**Descripción:** Libera un lote aprobado a inventario

**Response 200:**
```json
{
  "success": true,
  "message": "Lote liberado y enviado a Inventario",
  "data": {
    "id": 1,
    "batchNumber": "AFC-001-2026",
    "status": "RELEASED",
    "releasedAt": "2026-02-16T14:00:00Z"
  }
}
```

---

## MS-Planning

### 1. Crear Orden de Producción

**Endpoint:** `POST /api/planning/orders`  
**Auth:** Bearer Token (Rol: CHIEF_PLANNING)  
**Descripción:** Crea una nueva orden de producción

**Request Body:**
```json
{
  "description": "Producción mensual de Paracetamol",
  "productName": "Paracetamol 500mg",
  "quantity": 10000
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Orden creada exitosamente",
  "data": {
    "id": 1,
    "orderNumber": "PLN-001-2026",
    "description": "Producción mensual de Paracetamol",
    "productName": "Paracetamol 500mg",
    "quantity": 10000,
    "status": "CREATED",
    "createdAt": "2026-02-10T08:00:00Z"
  }
}
```

---

### 2. Enviar Orden a Producción

**Endpoint:** `PUT /api/planning/orders/:id/send-to-production`  
**Auth:** Bearer Token (Rol: CHIEF_PLANNING)  
**Descripción:** Envía orden al área de producción

**Response 200:**
```json
{
  "success": true,
  "message": "Orden enviada a Producción exitosamente",
  "data": {
    "id": 1,
    "orderNumber": "PLN-001-2026",
    "status": "SENT",
    "approvedAt": "2026-02-10T09:00:00Z"
  }
}
```

---

## 📦 MS-Inventory

### 1. Consultar Stock

**Endpoint:** `GET /api/inventory/stock`  
**Auth:** Bearer Token (Rol: SUPERVISOR_INVENTORY)  
**Descripción:** Consulta el inventario general

**Query Params:**
- `lowStock` (opcional): true | false (filtra productos con stock ≤ 100)

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "productName": "Paracetamol 500mg",
      "quantity": 8500,
      "unit": "UNIDADES",
      "batchNumber": "AFC-001-2026",
      "expirationDate": "2028-02-15",
      "status": "ACTIVE",
      "isLowStock": false
    },
    {
      "id": 2,
      "productName": "Ibuprofeno 400mg",
      "quantity": 50,
      "unit": "UNIDADES",
      "batchNumber": "IBU-001-2026",
      "expirationDate": "2028-01-10",
      "status": "ACTIVE",
      "isLowStock": true
    }
  ]
}
```

---

### 2. Notificar Bajo Stock

**Endpoint:** `POST /api/inventory/stock/:productId/notify-planning`  
**Auth:** Bearer Token (Rol: SUPERVISOR_INVENTORY)  
**Descripción:** Notifica a planificación sobre bajo stock

**Response 200:**
```json
{
  "success": true,
  "message": "Notificación enviada a Planificación",
  "data": {
    "productName": "Ibuprofeno 400mg",
    "currentStock": 50,
    "notifiedAt": "2026-02-16T15:00:00Z"
  }
}
```

---

### 3. Crear Pedido

**Endpoint:** `POST /api/inventory/orders`  
**Auth:** Bearer Token (Rol: OPERATOR_INVENTORY)  
**Descripción:** Crea un pedido de distribución

**Request Body:**
```json
{
  "customerId": 5,
  "deliveryAddress": "5a Avenida 10-30 Zona 10, Ciudad de Guatemala",
  "items": [
    {
      "inventoryId": 1,
      "productName": "Paracetamol 500mg",
      "quantity": 500,
      "unitPrice": 0.50
    }
  ]
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Pedido creado exitosamente",
  "data": {
    "id": 1,
    "orderNumber": "VTN-001-2026",
    "customerId": 5,
    "customerName": "Farmacia Central",
    "totalAmount": 250.00,
    "status": "CREATED",
    "createdAt": "2026-02-16T16:00:00Z"
  }
}
```

---

### 4. Enviar Pedido

**Endpoint:** `PUT /api/inventory/orders/:id/ship`  
**Auth:** Bearer Token (Rol: OPERATOR_INVENTORY)  
**Descripción:** Marca pedido como enviado

**Response 200:**
```json
{
  "success": true,
  "message": "Pedido marcado como enviado",
  "data": {
    "id": 1,
    "orderNumber": "VTN-001-2026",
    "status": "IN_TRANSIT",
    "shippedAt": "2026-02-17T08:00:00Z"
  }
}
```

---

## Códigos de Estado HTTP

| Código | Significado | Uso |
|--------|-------------|-----|
| 200 | OK | Operación exitosa (GET, PUT) |
| 201 | Created | Recurso creado (POST) |
| 400 | Bad Request | Datos de entrada inválidos |
| 401 | Unauthorized | No autenticado (sin token o token inválido) |
| 403 | Forbidden | No autorizado (sin permisos para la acción) |
| 404 | Not Found | Recurso no encontrado |
| 500 | Internal Server Error | Error del servidor |

---

## Roles del Sistema

| Rol | Descripción | Área |
|-----|-------------|------|
| ADMIN | Administrador TI | Seguridad |
| SUPERVISOR_PRODUCTION | Supervisor de Producción | Producción |
| ASSISTANT_PRODUCTION | Asistente de Planta | Producción |
| SUPERVISOR_QC | Supervisor de QC | Calidad |
| OPERATOR_QC | Operador de QC | Calidad |
| CHIEF_PLANNING | Jefe de Planificación | Planificación |
| ASSISTANT_PLANNING | Asistente de Planificación | Planificación |
| SUPERVISOR_INVENTORY | Supervisor de Inventario | Inventario |
| OPERATOR_INVENTORY | Operador de Inventario | Inventario |
| CLIENT | Cliente Externo | E-commerce |

---