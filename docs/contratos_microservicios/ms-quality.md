# Contrato - ms-quality

## Resumen
- Transporte interno: NATS
- Exposición externa: HTTP vía API Gateway (`/quality`)
- Dominio: recepción de lotes finalizados, asignación, análisis, liberación/rechazo y logs.

## Endpoints HTTP (API Gateway)

Base: `{{baseUrl}}{{apiPrefix}}/quality`

| Método | Ruta | Body | Rol esperado |
|---|---|---|---|
| GET | `/batches` | No | `ADMIN`, `SUPERVISOR_QC`, `OPERATOR_QC` |
| PATCH | `/batches/:id/assign` | Sí | `ADMIN`, `SUPERVISOR_QC` |
| PATCH | `/batches/:id/analyze` | Sí | `ADMIN`, `OPERATOR_QC` |
| PATCH | `/batches/:id/release` | Sí | `ADMIN`, `SUPERVISOR_QC` |
| GET | `/logs` | No | `ADMIN` |

### Query params soportados

- `GET /quality/batches`
  - `status`: `PENDING | ANALYZING | APPROVED | REJECTED | RELEASED`
  - `assignedTo`: number

- `GET /quality/logs`
  - `batchReferenceId`, `performedBy`, `action`, `status`, `page`, `limit`

### Bodies esperados

`PATCH /quality/batches/:id/assign`

```json
{
  "performedBy": 1,
  "operatorId": 2,
  "comment": "Asignado para analisis"
}
```

`PATCH /quality/batches/:id/analyze`

```json
{
  "analystId": 2,
  "decision": "APPROVED",
  "analysisType": "Fisicoquimico",
  "results": {
    "ph": 6.5,
    "humedad": "2%"
  },
  "comments": "Cumple especificaciones",
  "skipAssignmentCheck": false
}
```

`PATCH /quality/batches/:id/release`

```json
{
  "performedBy": 1,
  "comment": "Lote liberado"
}
```

## Contratos NATS consumidos

| Pattern | Tipo | Payload esperado |
|---|---|---|
| `production.batches.finalized` | `EventPattern` | `NotifyBatchDto` |
| `quality.batches.notify` | `MessagePattern` | `NotifyBatchDto` |
| `quality.batches.list` | `MessagePattern` | `{ status?, assignedTo? }` |
| `quality.batches.assign` | `MessagePattern` | `{ batchReferenceId, operatorId, performedBy, comment? }` |
| `quality.batches.analyze` | `MessagePattern` | `{ batchReferenceId, analystId, decision, analysisType?, results?, comments?, skipAssignmentCheck? }` |
| `quality.batches.release` | `MessagePattern` | `{ batchReferenceId, performedBy, comment? }` |
| `quality.logs.list` | `MessagePattern` | filtros de logs |

### `NotifyBatchDto` actual

```json
{
  "batchId": 12,
  "batchNumber": "PCT-01-2026",
  "productName": "Paracetamol",
  "productType": "Tableta",
  "quantity": 1000,
  "unit": "unidad",
  "expirationDate": "2027-12-31T00:00:00.000Z",
  "performedBy": 1
}
```

## Eventos emitidos

- `production.batches.reject.receive` (cuando análisis resulta `REJECTED`)
- `inventory.batches.receive` (cuando lote aprobado se libera)

### Payload emitido a producción (rechazo)

```json
{
  "batchId": 12,
  "batchNumber": "PCT-01-2026",
  "reason": "Rechazado por control de calidad"
}
```

### Payload emitido a inventario (liberación)

```json
{
  "nombreProducto": "Paracetamol",
  "tipoProducto": "Tableta",
  "cantidad": 1000,
  "unidad": "unidad",
  "numeroLote": "PCT-01-2026",
  "fechaVencimiento": "2027-12-31T00:00:00.000Z",
  "usuarioId": 1
}
```

## Respuesta típica

```json
{
  "statusCode": 200,
  "message": "...",
  "data": {}
}
```
