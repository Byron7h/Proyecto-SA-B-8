# Contrato - ms-inventory

## Resumen
- Transporte: NATS
- Tipo de contratos: `MessagePattern` + `EventPattern`
- Dominio: inventario de lotes, bajo stock, pedidos y logs.

## Patrones/Evento consumidos
| Pattern | Tipo | Payload esperado |
|---|---|---|
| `inventario.trasladar` | MessagePattern | `{ nombreProducto, tipoProducto, cantidad, unidad, numeroLote, fechaVencimiento, usuarioId }` |
| `inventory.batches.receive` | EventPattern | `{ nombreProducto, tipoProducto, cantidad, unidad, numeroLote, fechaVencimiento, usuarioId }` |
| `inventario.obtenerStock` | MessagePattern | `{}` |
| `inventario.bajoStock` | MessagePattern | `{}` |
| `inventario.notificarStock` | MessagePattern | `{ inventarioId, usuarioId, email? }` |
| `inventario.crearPedido` | MessagePattern | `{ dto, usuarioId }` |
| `inventario.obtenerPedidos` | MessagePattern | `{}` |
| `inventario.obtenerPedido` | MessagePattern | `{ id }` |
| `inventario.enviarPedido` | MessagePattern | `{ id, usuarioId }` |
| `inventario.finalizarPedido` | MessagePattern | `{ id, usuarioId }` |
| `inventario.logs` | MessagePattern | `{ usuarioId?, fechaInicio?, fechaFin?, accion? }` |

## Integración saliente (dependencia)
`ms-inventory` envía solicitud a `ms-notifications` cuando hay alerta de bajo stock:
- `notifications.email.send`

Plantilla usada:
- `inventory.low-stock`

## Ejemplo de payload de notificación de bajo stock
```json
{
  "inventarioId": 15,
  "usuarioId": 3,
  "email": "jefe.planificacion@empresa.com"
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
