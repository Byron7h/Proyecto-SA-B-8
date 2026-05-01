# Fluent Bit: Configuración del Parser JSON para Kibana
## Para Persona 1 — Infraestructura de observabilidad

**De:** Persona 3 (Logging estructurado + Kibana)  
**Para:** Persona 1 (Infraestructura — Fluent Bit, Elasticsearch)  
**Asunto:** Agregar parser JSON a Fluent Bit para que Kibana reciba logs estructurados

---

## El problema

En los microservicios (ms-inventory, ms-quality, ms-production), implementamos Winston con **salida JSON pura por stdout**:

```json
{
  "level": "info",
  "service": "ms-inventory",
  "message": "Lote AFC-01-2026 creado",
  "timestamp": "2026-04-15T10:00:00.000Z",
  "traceId": null
}
```

Sin embargo, **Fluent Bit está recibiendo este JSON como un string plano** dentro del campo `log`, sin parsearlo. Elasticsearch lo indexa así:

```
log: '{"level":"info","service":"ms-inventory","message":"...","timestamp":"..."}'
```

**Consecuencia:** En Kibana no puedo crear dashboards filtrados por `service`, `level`, `message` porque esos campos **no existen como separados**. Todo está "aplastado" en un único string.

---

## Diagnóstico — Cómo verificar

Ejecuta esto en tu entorno de Kubernetes:

```bash
# 1. Ver los logs capturados por Fluent Bit en tiempo real
kubectl logs -f daemonset/fluent-bit -n observability | head -20

# 2. Conectar a Elasticsearch y ver un documento real
kubectl port-forward svc/elasticsearch 9200:9200 -n observability
# Luego en otra terminal:
curl -s http://localhost:9200/pharm-logs-*/_search?pretty | jq '.hits.hits[0]._source'
```

Si ves el campo `log` como un **string JSON sin parsear**, necesitas agregar el parser que te explico abajo.

---

## Solución: Agregar Parser JSON a Fluent Bit

### Contexto técnico

Fluent Bit tiene dos componentes clave:

1. **INPUT** — recibe los logs del pod
2. **FILTER** — transforma los logs
3. **OUTPUT** — envía a Elasticsearch

Necesitas agregar un **FILTER** que tome el campo `log` (que contiene JSON como string) y lo **"explote"** en campos individuales.

---

### Cambios en el ConfigMap de Fluent Bit

Tu ConfigMap de Fluent Bit en `k8s/fase3/fluent-bit-config.yaml` o donde esté la configuración debe tener:

#### 1. Definir el parser JSON (sección `[PARSERS]`)

```ini
[PARSER]
    Name        json_parser
    Format      json
    Time_Key    timestamp
    Time_Format %Y-%m-%dT%H:%M:%S.%LZ
    Time_Keep   On
```

**Explicación:**
- `Name`: identificador único del parser
- `Format`: tipo de formato (json, regex, etc.)
- `Time_Key`: el campo que Fluent Bit usará como timestamp (es el que Elasticsearch marcará como `@timestamp`)
- `Time_Format`: formato ISO-8601 que generan nuestros logs con Winston
- `Time_Keep`: mantener el campo original en el documento

#### 2. Aplicar el parser con un FILTER (sección `[FILTER]`)

```ini
[FILTER]
    Name         parser
    Match        kube.*
    Key_Name     log
    Parser       json_parser
    Reserve_Data On
    Preserve_Key Off
```

**Explicación:**
- `Name`: tipo de filtro (parser)
- `Match`: patrón de logs a procesar (kube.* = todos los pods de K8s)
- `Key_Name`: el campo que contiene el JSON a parsear (en nuestro caso `log`)
- `Parser`: nombre del parser definido arriba (debe coincidir)
- `Reserve_Data`: si el parsing falla, guardar el log original para no perder datos
- `Preserve_Key`: NO mantener el campo `log` original después de parsearlo (para limpiar el documento)

---

### Estructura completa del ConfigMap (ejemplo)

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: fluent-bit-config
  namespace: observability
data:
  fluent-bit.conf: |
    [SERVICE]
        Daemon                  Off
        Flush                   1
        Log_Level               info
        Parsers_File            parsers.conf
        Parsers_File            custom_parsers.conf

    [INPUT]
        Name              tail
        Tag               kube.*
        Path              /var/log/containers/*.log
        Parser            docker
        DB                /var/log/flb_kube.db
        Mem_Buf_Limit     50MB
        Skip_Long_Lines   On

    # ← AGREGAR ESTE FILTER
    [FILTER]
        Name         parser
        Match        kube.*
        Key_Name     log
        Parser       json_parser
        Reserve_Data On
        Preserve_Key Off

    [FILTER]
        Name                kubernetes
        Match               kube.*
        Kube_URL            https://kubernetes.default.svc:443
        Kube_CA_File        /var/run/secrets/kubernetes.io/serviceaccount/ca.crt
        Kube_Token_File     /var/run/secrets/kubernetes.io/serviceaccount/token
        Kube_Tag_Prefix     kube.var.log.containers.
        Merge_Log           On

    [OUTPUT]
        Name            es
        Match           kube.*
        Host            ${ELASTICSEARCH_HOST}
        Port            ${ELASTICSEARCH_PORT}
        HTTP_User       ${ELASTICSEARCH_USER}
        HTTP_Passwd     ${ELASTICSEARCH_PASSWORD}
        Index           pharm-logs-${HOSTNAME}-%Y.%m.%d
        Type            _doc
        Retry_Limit     5

  # ← AGREGAR ESTA SECCIÓN
  custom_parsers.conf: |
    [PARSER]
        Name        json_parser
        Format      json
        Time_Key    timestamp
        Time_Format %Y-%m-%dT%H:%M:%S.%LZ
        Time_Keep   On
```

---

## Verificación post-cambio

Después de aplicar el ConfigMap y reiniciar el DaemonSet de Fluent Bit:

```bash
# 1. Redeploy del DaemonSet
kubectl set env daemonset/fluent-bit -n observability RESTART_DATE="$(date)"

# 2. Esperar a que los pods reinicien
kubectl rollout status daemonset/fluent-bit -n observability

# 3. Revisar los logs del DaemonSet
kubectl logs -f daemonset/fluent-bit -n observability --tail 50
```

Luego verifica en Elasticsearch:

```bash
# Conectar a Elasticsearch
kubectl port-forward svc/elasticsearch 9200:9200 -n observability

# En otra terminal, revisar un documento
curl -s http://localhost:9200/pharm-logs-*/_search?size=1&pretty | jq '.hits.hits[0]._source'
```

**Esperado — Documento con campos parseados:**

```json
{
  "level": "info",
  "service": "ms-inventory",
  "message": "Lote AFC-01-2026 creado",
  "timestamp": "2026-04-15T10:00:00.000Z",
  "traceId": null,
  "@timestamp": "2026-04-15T10:00:00.000Z",
  "kubernetes": {
    "pod_name": "ms-inventory-abc123",
    "namespace_name": "pharmapp-dev",
    ...
  }
}
```

**Incorrecto — Documento sin parsear (necesita la solución):**

```json
{
  "log": "{\"level\":\"info\",\"service\":\"ms-inventory\",\"message\":\"...\"}",
  "@timestamp": "2026-04-15T10:00:00.000Z",
  "kubernetes": { ... }
}
```

---

## Validación de Kibana (después del cambio)

Una vez que Fluent Bit envíe los campos separados, en Kibana:

1. **Management → Stack Management → Data Views**
2. **pharm-logs-*** 
3. **Refresh fields** (botón en la esquina)

Deberías ver estos campos automáticamente detectados:

- ✅ `level` (tipo keyword)
- ✅ `service` (tipo keyword)
- ✅ `message` (tipo text)
- ✅ `timestamp` (tipo date)
- ✅ `traceId` (tipo keyword)

**En Discover**, ahora puedes hacer queries como:

```
service: "ms-inventory" AND level: "error"
```

Y crear dashboards con visualizaciones por `service` y `level`.

---

## Alternativa temporal: Runtime Fields (si no puedes cambiar Fluent Bit aún)

Si por alguna razón no puedes editar la configuración de Fluent Bit ahora, puedo proporcionar instrucciones para crear **Runtime Fields** en Kibana que extraigan los datos del string JSON. Pero **no es lo ideal** para producción.

---

## Tabla de diagnóstico

| Síntoma | Causa | Solución |
|---------|-------|----------|
| Campo `log` es un string JSON sin parsear | Falta el FILTER parser en Fluent Bit | Agregar el FILTER parser + PARSER json_parser al ConfigMap |
| Los microservicios loguean JSON pero Kibana no ve los campos | Winston está OK, Fluent Bit NO parsea | Verificar que el FILTER parser esté activo en el DaemonSet |
| El DaemonSet reinicia constantemente | ConfigMap mal formado (YAML inválido) | Revisar `kubectl logs daemonset/fluent-bit -n observability` |
| En Elasticsearch aparece `parse_error` | Parser JSON con formato incorrecto | Verificar que `Time_Format` coincida con nuestro ISO-8601 |

---

## Resumen para la reunión del equipo

**¿Qué necesitas hacer (Persona 1)?**
1. Agregar un `[PARSER]` JSON a tu ConfigMap de Fluent Bit
2. Agregar un `[FILTER]` que aplique ese parser al campo `log`
3. Reiniciar el DaemonSet de Fluent Bit
4. Verificar en Elasticsearch que los campos se parsearon correctamente

**¿Cuánto tiempo?** 10-15 minutos de cambio + testing.

**¿Qué gano yo (Persona 3)?** Campos separados en Kibana → puedo crear dashboards reales por servicio y nivel de log.

---

## Preguntas frecuentes

**P: ¿Y si cambio el `Time_Format` a otro?**  
R: Asegúrate de que coincida exactamente con el que genera Winston. En nuestro caso es ISO-8601: `%Y-%m-%dT%H:%M:%S.%LZ`. Si no coincide, Fluent Bit no reconocerá el timestamp y usará la hora de captura.

**P: ¿Qué pasa si el JSON es inválido?**  
R: Con `Reserve_Data On`, Fluent Bit guarda el log completo en el campo `log` original si el parsing falla. No pierdes datos.

**P: ¿Necesito cambiar el OUTPUT a Elasticsearch?**  
R: No, el OUTPUT ya está bien. Solo necesitas el FILTER parser.

**P: ¿Esto afecta logs de nginx o del frontend?**  
R: No directamente. El Match pattern `kube.*` procesa todos los logs de K8s. Si nginx no produce JSON, el parser simplemente no lo parseará (gracias a `Reserve_Data`).

---

**Contacto:** Si necesitas clarificación, avísame. Persona 3.
