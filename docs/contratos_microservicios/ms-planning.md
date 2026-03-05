# Contrato - ms-planning

## Resumen
- Transporte: NATS
- Tipo de contratos: `MessagePattern` + emisión de evento
- Dominio: planificación de órdenes de producción.

## Patrones consumidos
| Pattern | Payload esperado |
|---|---|
| `planning.create` | `{ dto, userId }` |
| `planning.caducadas` | `{}` |
| `planning.eliminar` | `{ id, userId }` |
| `planning.enviarProduccion` | `{ id, userId }` |
| `planning.modificar` | `{ id, userId }` |
| `planning.generarNueva` | `{ id, usuarioId }` |
| `planning.guardarModificacion` | `{ id, dto, userId }` |
| `planning.obtenerCreadas` | `{}` |
| `planning.obtenerActivas` | `{}` |
| `planning.obtenerPorId` | `{ id }` |
| `planning.enProduccion` | `{}` |
| `planning.logs` | `{ usuario?, fechaInicio?, fechaFin?, accion? }` |

## Evento emitido
Cuando se ejecuta `planning.enviarProduccion`, el servicio emite:
- `orden_enviada_a_produccion`

### Payload emitido (según código)
```json
{
  "noOrden": "PLN-1-2026",
  "descripcion": "Producción lote mensual",
  "productoAProducir": "Paracetamol 500mg",
  "fechaLimite": "2026-03-30T00:00:00.000Z"
}
```

## Ejemplo de request NATS
### Crear planificación
```json
{
  "dto": {
    "descripcion": "Nueva orden",
    "producto": "Ibuprofeno",
    "cantidad": 1000,
    "fecha_vencimiento": "2026-05-10"
  },
  "userId": 1
}
```

## Respuesta esperada
```json
{
  "statusCode": 200,
  "message": "...",
  "data": {}
}
```
