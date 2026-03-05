# Contrato - ms-production

## Resumen
- Transporte: NATS
- Tipo de contratos: `MessagePattern` (`cmd`) + `EventPattern`
- Dominio: fórmulas, lotes, órdenes de producción y auditoría.

## Evento consumido
| Pattern | Tipo | Payload esperado |
|---|---|---|
| `orden_enviada_a_produccion` | EventPattern | `{ noOrden, descripcion, productoAProducir, fechaLimite }` |

## Patrones consumidos por comando

### Fórmulas
| cmd |
|---|
| `create_formula` |
| `get_all_formulas` |
| `get_active_formulas` |
| `get_formula` |
| `update_formula` |
| `delete_formula` |

### Lotes
| cmd |
|---|
| `create_lote` |
| `get_visible_lotes` |
| `get_all_lotes` |
| `get_lotes_by_estado` |
| `get_lote` |
| `update_lote` |
| `finalizar_lote` |
| `delete_lote` |

### Órdenes
| cmd |
|---|
| `get_ordenes_produccion` |
| `iniciar_orden_produccion` |
| `finalizar_orden_produccion` |

### Logs
| cmd |
|---|
| `get_logs_produccion` |
| `get_logs_by_modulo` |

## Evento emitido
Al finalizar lote se emite:
- `lote_finalizado`

### Payload emitido (según código)
```json
{
  "nombreProducto": "Paracetamol",
  "tipoProducto": "Tableta",
  "cantidad": 1000,
  "unidad": "unidad",
  "numeroLote": "PCT-01-2026",
  "fechaVencimiento": "2027-12-31T00:00:00.000Z",
  "usuarioId": 2
}
```

## Ejemplo de request por cmd
```json
{
  "pattern": { "cmd": "create_lote" },
  "data": {
    "nombreProducto": "Paracetamol",
    "fechaCaducidad": "2027-12-31",
    "cantidad": 1000,
    "tipo": "Tableta",
    "formulaId": 1
  }
}
```
