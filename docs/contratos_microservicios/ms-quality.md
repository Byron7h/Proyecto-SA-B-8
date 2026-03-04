# Contrato - ms-quality

## Resumen
- Transporte: NATS
- Tipo de contratos: `MessagePattern`
- Dominio: recepción de lotes, muestreo, análisis, liberación/rechazo y logs.

## Patrones consumidos

### Sampling
| Pattern | Payload esperado |
|---|---|
| `quality.batches.notify` | `{ batchId, batchNumber, productName?, performedBy? }` |
| `quality.batches.list` | filtros (`status`, `assignedTo`) |
| `quality.batches.assign` | `{ batchReferenceId, operatorId, performedBy, comment? }` |

### Analysis
| Pattern | Payload esperado |
|---|---|
| `quality.batches.analyze` | `{ batchReferenceId, analystId, decision, analysisType?, results?, comments? }` |
| `quality.batches.release` | `{ batchReferenceId, performedBy, comment? }` |

### Logs
| Pattern | Payload esperado |
|---|---|
| `quality.logs.list` | filtros de logs (batch, usuario, acción, estado, paginación) |

## Eventos emitidos
- `production.batches.reject.receive` (cuando un análisis es `REJECTED`)
- `inventory.batches.receive` (cuando se libera un lote aprobado)

## Payload de eventos emitidos
### Rechazo a producción
```json
{
  "batchId": 12,
  "batchNumber": "PCT-01-2026",
  "reason": "Rechazado por control de calidad"
}
```

### Liberación a inventario
```json
{
  "batchId": 12,
  "batchNumber": "PCT-01-2026",
  "productName": "Paracetamol"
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
