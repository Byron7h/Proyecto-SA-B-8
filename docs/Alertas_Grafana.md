# Documentación de Alertas - Grafana

## Descripción General

Se han implementado cuatro alertas de monitoreo proactivo en Grafana para el cluster de Kubernetes `pharmapp-dev`. Estas alertas están configuradas bajo el grupo de evaluación `pharmapp-1m` con un intervalo de evaluación de 1 minuto, lo que permite detectar anomalías en tiempo real con baja latencia.

**Herramientas utilizadas:**
- **Grafana**: Plataforma de visualización y alertas
- **Prometheus**: Base de datos de series de tiempo para recolección de métricas
- **Kubernetes (GKE)**: Orquestador de contenedores con fuente de métricas (kube-state-metrics, node-exporter, cAdvisor)
- **NestJS prom-client**: Instrumentación de aplicaciones para exportar métricas personalizadas

**Punto de contacto para notificaciones:** Administrador (`Administrador`)  
**Carpeta de alertas:** `Pharmapp Alerts`

---

## 1. Alert: CPU > 80% por pod

### Propósito
Detectar pods que están consumiendo más del 80% de su CPU asignada, indicando posibles cuellos de botella o recursos insuficientes.

### Query PromQL

```promql
100 * (
  sum by (pod) (
    rate(container_cpu_usage_seconds_total{job="kubernetes-cadvisor", namespace="pharmapp-dev", container!=""}[5m])
  )
  /
  clamp_min(
    sum by (pod) (
      kube_pod_container_resource_limits{namespace="pharmapp-dev", resource="cpu", unit="core"}
    ),
    0.001
  )
)
```

### Explicación de la query

1. **`container_cpu_usage_seconds_total`**: Métrica de cAdvisor que registra segundos de CPU consumidos por contenedor
2. **`rate(...[5m])`**: Calcula la tasa de cambio en los últimos 5 minutos (convierte a CPU cores)
3. **`kube_pod_container_resource_limits`**: Límite de CPU asignado al pod (definido en requests/limits de Kubernetes)
4. **Normalización con 100**: Convierte la fracción a porcentaje
5. **`clamp_min(..., 0.001)`**: Evita divisiones por cero cuando no hay límites definidos

### Parámetros de la alerta

| Parámetro | Valor | Descripción |
|-----------|-------|-------------|
| **Condición** | `IS ABOVE 80` | Se activa cuando CPU supera el 80% del límite |
| **Periodo de espera (pending)** | 1m | Requiere mantener la condición por 1 minuto antes de disparo |
| **Intervalo de evaluación** | 1m | Se evalúa cada minuto |
| **Etiquetas** | `severity: critical` | Clasificación de criticidad |

### Estado esperado

La alerta debe mostrar estado **Normal** mientras los pods mantengan uso de CPU por debajo del 80%. Cuando el uso supere el umbral, cambiará a **Firing**.

![CPU > 80%](./imgs/alertas/CPU%20mayor%20que%2080.png)

---

## 2. Alert: Reinicios frecuentes de pods

### Propósito
Detectar pods que se están reiniciando de forma frecuente, lo que indica inestabilidad, fallos de aplicación o recursos insuficientes.

### Query PromQL

```promql
sum by (pod, container) (
  increase(kube_pod_container_status_restarts_total{namespace="pharmapp-dev"}[10m])
)
```

### Explicación de la query

1. **`kube_pod_container_status_restarts_total`**: Contador acumulado de reinicios por contenedor (proporcionado por kube-state-metrics)
2. **`increase(...[10m])`**: Calcula cuántos reinicios ocurrieron en los últimos 10 minutos
3. **`sum by (pod, container)`**: Agrupa por pod y contenedor para identificar qué exactamente se reinició
4. La métrica se incrementa cada vez que Kubernetes detecta que un contenedor fue reiniciado

### Parámetros de la alerta

| Parámetro | Valor | Descripción |
|-----------|-------|-------------|
| **Condición** | `IS ABOVE 2` | Se activa cuando hay más de 2 reinicios en 10 minutos |
| **Periodo de espera (pending)** | 1m | Requiere mantener la condición por 1 minuto |
| **Intervalo de evaluación** | 1m | Se evalúa cada minuto |
| **Etiquetas** | `severity: critical`, `type: restarts` | Indica problema de estabilidad |

### Estado esperado

La alerta debe permanecer en **Normal** en condiciones operativas estables. Un pod reiniciándose ocasionalmente es normal; esta alerta se dispara solo si hay patrón repetido.

![Reinicios frecuentes](./imgs/alertas/reinicios%20frecuentes.png)

---

## 3. Alert: Latencia p95 alta

### Propósito
Monitorear el percentil 95 de latencia de las solicitudes HTTP, detectando degradación del rendimiento de los microservicios.

### Query PromQL

```promql
histogram_quantile(
  0.95,
  sum by (job, le) (
    rate(app_request_duration_seconds_bucket{job=~"ms-users|ms-inventory|ms-quality"}[5m])
  )
)
```

### Explicación de la query

1. **`app_request_duration_seconds_bucket`**: Histograma de latencias exportado por prom-client en cada microservicio
2. **Buckets configurados**: `[0.01s, 0.05s, 0.1s, 0.3s, 0.5s, 1s, 2s, 5s]` (segundos)
3. **`rate(...[5m])`**: Calcula la tasa de solicitudes en cada bucket de latencia durante 5 minutos
4. **`histogram_quantile(0.95, ...)`**: Estima el valor donde el 95% de las solicitudes están por debajo
5. **Microservicios monitoreados**: ms-users, ms-inventory, ms-quality

### Parámetros de la alerta

| Parámetro | Valor | Descripción |
|-----------|-------|-------------|
| **Condición** | `IS ABOVE 1` | Se activa cuando p95 supera 1 segundo |
| **Periodo de espera (pending)** | 1m | Requiere mantener la condición por 1 minuto |
| **Intervalo de evaluación** | 1m | Se evalúa cada minuto |
| **Etiquetas** | `severity: warning`, `type: latency` | Indica degradación de performance |

### Estado esperado

Bajo operación normal, p95 debería estar entre 0.1-0.5 segundos. La alerta se dispara cuando sistémicamente el 95% de requests toman más de 1 segundo.

![Latencia p95 alta](./imgs/alertas/latencia%20alta.png)

---

## 4. Alert: Errores HTTP críticos

### Propósito
Detectar aumento en la tasa de errores en los microservicios, indicando fallos funcionales o problemas de disponibilidad.

### Query PromQL

```promql
(
  sum by (job) (
    rate(app_errors_total{job=~"ms-users|ms-inventory|ms-quality"}[5m])
  )
  /
  clamp_min(
    sum by (job) (
      rate(app_requests_total{job=~"ms-users|ms-inventory|ms-quality"}[5m])
    ),
    0.001
  )
) * 100
```

### Explicación de la query

1. **`app_errors_total`**: Contador de errores exportado por prom-client (incrementa cuando una solicitud falla)
2. **`app_requests_total`**: Contador total de solicitudes procesadas
3. **`rate(...[5m])`**: Calcula la tasa de cambio en los últimos 5 minutos (solicitudes/segundo)
4. **División numerador/denominador**: Calcula el porcentaje de errores: (errores/requests) * 100
5. **`clamp_min(..., 0.001)`**: Evita divisiones por cero cuando no hay solicitudes
6. **Microservicios monitoreados**: ms-users, ms-inventory, ms-quality

### Notas técnicas

- La métrica `app_errors_total` solo se registra en Prometheus cuando ocurre un error, por lo que servicios sin errores recientes pueden no aparecer en los resultados de la query
- Esto es comportamiento esperado y no indica un problema de configuración
- Cuando un servicio reciba solicitudes que generen errores, la métrica se creará automáticamente

### Parámetros de la alerta

| Parámetro | Valor | Descripción |
|-----------|-------|-------------|
| **Condición** | `IS ABOVE 0` | Se activa cuando la tasa de error supera 0% (cualquier error) |
| **Periodo de espera (pending)** | 1m | Requiere mantener errores por 1 minuto |
| **Intervalo de evaluación** | 1m | Se evalúa cada minuto |
| **Etiquetas** | `severity: critical`, `type: errors` | Indica problema funcional |

### Estado esperado

La alerta debe permanecer en **Normal** cuando la tasa de error es 0%. Se dispara cuando cualquier microservicio registre errores sostenidos durante 5 minutos.

![Errores HTTP críticos](./imgs/alertas/errores%20http.png)

---

## Visión General del Dashboard

Las cuatro alertas se administran de forma centralizada en Grafana desde el grupo de alertas `pharmapp-1m`:

![Vista general de alertas](./imgs/alertas/alertas.png)

---

## Incidente Registrado: CrashLoopBackOff en ms-inventory

### Descripción del incidente

Durante el proceso de validación del sistema de alertas, la alerta **"Reinicios frecuentes de pods"** se disparó de forma real como consecuencia de un fallo en el servicio `ms-inventory`. Esto constituyó la primera prueba en producción de que el sistema de alertas funciona correctamente.

### Cronología

- **Hora aproximada del evento**: 22:00 hrs 
- **Alerta disparada**: Reinicios frecuentes de pods
- **Instancias en Firing**: 2 (pods de ms-inventory)

### Pods afectados

| Pod | Estado | Reinicios | Tiempo en estado |
|-----|--------|-----------|-----------------|
| `ms-inventory-555f4bb684-cdp55` | CrashLoopBackOff | 8 | ~3m16s |
 `ms-inventory-555f4bb684-7fhg8` | 0/1 (no ready) | 8 | ~2m50s 

### Evidencia en Grafana

La query de la alerta detectó el incremento de reinicios de los pods de ms-inventory cruzando el umbral de 2 en una ventana de 10 minutos. El gráfico muestra claramente el alza a partir de las 21:59 hrs:

![Alerta Firing - Query](./imgs/alertas/AlertasFired1%20(1).png)

Vista general del panel de alertas mostrando "Reinicios frecuentes de pods" en estado **Firing**, mientras las demás alertas permanecen en **Normal**:

![Alerta Firing - Panel general](./imgs/alertas/AlertasFired1%20(2).png)

### Verificación con kubectl

La verificación del estado del cluster mediante `kubectl` confirmó que los pods de ms-inventory estaban efectivamente en estado `CrashLoopBackOff` con 8 reinicios cada uno, validando que la alerta detectó el problema de forma precisa:

![kubectl CrashLoopBackOff](./imgs/alertas/comando_en_kubectl_revisar_pods_crash.png)

### Conclusión

El incidente demostró que el pipeline de observabilidad completo funciona correctamente:

1. Los pods entran en `CrashLoopBackOff` → Kubernetes incrementa el contador `kube_pod_container_status_restarts_total`
2. Prometheus recolecta la métrica en su siguiente ciclo de scrape (cada 30s)
3. Grafana evalúa la query cada 1 minuto y detecta que el `increase()` supera el umbral de 2
4. La alerta cambia a estado **Firing** y notifica al contacto configurado

---

## Monitoreo y Gestión

### Acceso a las alertas
1. Navegar a **Grafana** → **Alerts & IRM** → **Alert rules**
2. Seleccionar el grupo `pharmapp-1m` en la carpeta `Pharmapp Alerts`

### Estados posibles de una alerta
- **Normal**: Condición no cumplida, sin incidentes
- **Pending**: Condición cumplida pero dentro del periodo de espera
- **Firing**: Condición cumplida y persistente, notificación enviada