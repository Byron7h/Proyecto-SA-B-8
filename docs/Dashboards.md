# Documentación de Dashboards - Grafana

## Descripción General

Se han implementado cuatro dashboards de monitoreo en Grafana para el sistema Pharmapp. Dos de ellos cubren la infraestructura del cluster de Kubernetes y dos proporcionan observabilidad a nivel de microservicio. Todos los dashboards consumen datos desde Prometheus como única fuente de datos, con un intervalo de refresco automático de 30 segundos.

**Herramientas y fuentes de datos utilizadas:**

| Herramienta | Rol | Métricas que expone |
|-------------|-----|---------------------|
| **Grafana** | Plataforma de visualización | — |
| **Prometheus** | Base de datos de series de tiempo | Almacena y sirve todas las métricas |
| **node-exporter** | Agente en cada nodo de Kubernetes | CPU, RAM, disco, red a nivel de nodo |
| **kube-state-metrics** | Exportador de estado del cluster | Pods, HPAs, nodos, deployments, recursos asignados |
| **cAdvisor** | Integrado en kubelet (job: `kubernetes-cadvisor`) | CPU y RAM consumidos por contenedor/pod |
| **NestJS prom-client** | Instrumentación en cada microservicio | Requests, errores, latencia (histograma) |

**Dashboards disponibles:**

| Dashboard | Título en Grafana | Alcance |
|-----------|-------------------|---------|
| Kubernetes Cluster | `Kubernetes Cluster` | Infraestructura completa del cluster |
| MS-USERS | `MS-USERS` | Microservicio de usuarios |
| MS-INVENTORY | `MS-INVENTORY` | Microservicio de inventario |
| MS-QUALITY | `MS-QUALITY` | Microservicio de calidad |

---

## 1. Dashboard: Kubernetes Cluster

Este dashboard provee una visión transversal de toda la infraestructura del cluster GKE. A diferencia de los dashboards de microservicio, sus datos provienen exclusivamente de exportadores de sistema (node-exporter, kube-state-metrics, cAdvisor) y no de la instrumentación de aplicación.

![Vista completa - Cluster](./imgs/Dashboards/dashboard%20Cluster.png)

El dashboard está organizado en cuatro secciones (filas):

---

### 1.1 Sección: KPIs del Clúster

Fila de seis paneles tipo **Stat** que presentan el estado general del cluster en tiempo real.

![KPIs del Cluster](./imgs/Dashboards/KPIS_CLUSTER.png)

#### Panel: Nodos activos
- **Tipo**: Stat
- **Fuente**: kube-state-metrics
- **Query**:
  ```promql
  count(kube_node_info)
  ```
- **Descripción**: Cuenta el número total de nodos registrados en el cluster. La métrica `kube_node_info` tiene una serie por cada nodo activo.

#### Panel: CPU clúster utilizada (%)
- **Tipo**: Stat (con sparkline)
- **Fuente**: node-exporter
- **Query**:
  ```promql
  100 * (1 - avg(rate(node_cpu_seconds_total{job="node-exporter", mode="idle"}[5m])))
  ```
- **Descripción**: Calcula el porcentaje de CPU utilizado en el cluster. Promedia la tasa de CPU en modo `idle` sobre todos los nodos y lo invierte para obtener el uso.

#### Panel: Pods pharmapp-dev
- **Tipo**: Stat
- **Fuente**: kube-state-metrics
- **Query**:
  ```promql
  count(kube_pod_status_phase{namespace="pharmapp-dev", phase="Running"})
  ```
- **Descripción**: Número de pods en estado `Running` dentro del namespace de desarrollo `pharmapp-dev`.

#### Panel: Pods Running (total clúster)
- **Tipo**: Stat
- **Fuente**: kube-state-metrics
- **Query**:
  ```promql
  count(kube_pod_status_phase{phase="Running"})
  ```
- **Descripción**: Total de pods en ejecución en todos los namespaces del cluster.

#### Panel: RAM clúster usada
- **Tipo**: Stat (con sparkline)
- **Fuente**: node-exporter
- **Query**:
  ```promql
  sum(node_memory_MemTotal_bytes{job="node-exporter"} - node_memory_MemAvailable_bytes{job="node-exporter"})
  ```
- **Descripción**: Suma la memoria usada (total − disponible) en todos los nodos del cluster.

#### Panel: HPAs activos (pharmapp)
- **Tipo**: Stat
- **Fuente**: kube-state-metrics
- **Query**:
  ```promql
  count(kube_horizontalpodautoscaler_info{namespace=~"pharmapp.*"})
  ```
- **Descripción**: Cuenta los Horizontal Pod Autoscalers configurados en namespaces con prefijo `pharmapp`.

---

### 1.2 Sección: Uso de Recursos por Nodo

Dos paneles tipo **Timeseries** que muestran la evolución histórica de CPU y RAM a nivel de nodo individual.

![Uso de Recursos por Nodo](./imgs/Dashboards/Uso%20de%20Recursos%20por%20nodo.png)

#### Panel: CPU por nodo (%)
- **Tipo**: Timeseries
- **Fuente**: node-exporter + kube-state-metrics (join)
- **Query**:
  ```promql
  100 * (1 - avg by(instance)(rate(node_cpu_seconds_total{job="node-exporter",mode="idle"}[5m]))
    * on(instance) group_left(node)
    label_replace(
      max by(node, internal_ip)(kube_node_info),
      "instance", "$1", "internal_ip", "(.*)"
    )
  )
  ```
- **Descripción**: Calcula el porcentaje de CPU usada por nodo. Se requiere un join con `kube_node_info` para mapear la IP interna del nodo (label `instance` en node-exporter) al nombre del nodo (label `node` en kube-state-metrics). Sin este join, los paneles mostrarían IPs en lugar de nombres de nodo. El `label_replace` convierte el campo `internal_ip` al formato esperado por `instance`.

#### Panel: RAM usada por nodo
- **Tipo**: Timeseries
- **Fuente**: node-exporter
- **Query**:
  ```promql
  node_memory_MemTotal_bytes{job="node-exporter"} - node_memory_MemAvailable_bytes{job="node-exporter"}
  ```
- **Descripción**: Memoria usada por nodo calculada como la diferencia entre memoria total y disponible. El label `node` es provisto por el relabeling de Prometheus al scrapear node-exporter.

---

### 1.3 Sección: Recursos por Pod (pharmapp-dev)

Dos paneles tipo **Timeseries** con desglose de consumo de recursos a nivel de pod individual dentro del namespace `pharmapp-dev`.

![Recursos por Pod](./imgs/Dashboards/Recursos%20por%20Pod_Pharmadev.png)

#### Panel: CPU por pod (pharmapp-dev)
- **Tipo**: Timeseries
- **Fuente**: cAdvisor (job: `kubernetes-cadvisor`)
- **Query**:
  ```promql
  sum by(pod)(
    rate(container_cpu_usage_seconds_total{
      job="kubernetes-cadvisor",
      namespace="pharmapp-dev",
      container!=""
    }[5m])
  )
  ```
- **Descripción**: Calcula el consumo de CPU en cores por pod. `container_cpu_usage_seconds_total` es una métrica acumulada; el `rate()` la convierte a cores por segundo. El filtro `container!=""` excluye el contenedor pause de infraestructura de Kubernetes.

#### Panel: RAM por pod (pharmapp-dev)
- **Tipo**: Timeseries
- **Fuente**: cAdvisor (job: `kubernetes-cadvisor`)
- **Query**:
  ```promql
  sum by(pod)(
    container_memory_working_set_bytes{
      job="kubernetes-cadvisor",
      namespace="pharmapp-dev",
      container!=""
    }
  )
  ```
- **Descripción**: Memoria activa (working set) usada por cada pod. El working set es la memoria que el kernel no puede reclamar sin impactar el proceso, siendo la métrica más representativa del consumo real.

---

### 1.4 Sección: HPA Scaling

Dos paneles que permiten observar el comportamiento del autoscalado horizontal de pods.

![HPA Scaling](./imgs/Dashboards/HPA%20Scaling.png)

#### Panel: HPA: réplicas actuales vs máximo
- **Tipo**: Timeseries
- **Fuente**: kube-state-metrics
- **Queries**:
  - **A** (réplicas actuales, línea sólida):
    ```promql
    max by(namespace,horizontalpodautoscaler)(
      kube_horizontalpodautoscaler_status_current_replicas{namespace=~"pharmapp.*"}
    )
    ```
  - **B** (réplicas máximas, línea punteada roja):
    ```promql
    max by(namespace,horizontalpodautoscaler)(
      kube_horizontalpodautoscaler_spec_max_replicas{namespace=~"pharmapp.*"}
    )
    ```
- **Descripción**: Visualiza si algún servicio está acercándose a su límite de escalado. Si la línea sólida (actual) toca la línea punteada roja (máximo), el HPA ha alcanzado su techo y no puede escalar más. La query B utiliza un override visual (línea roja, trazo punteado) para diferenciarlo claramente.

#### Panel: HPA: uso del límite (%)
- **Tipo**: Barchart (snapshot instantáneo)
- **Fuente**: kube-state-metrics
- **Query**:
  ```promql
  sort_desc(
    100 * kube_horizontalpodautoscaler_status_current_replicas{namespace=~"pharmapp.*"}
    / on(namespace,horizontalpodautoscaler)
    kube_horizontalpodautoscaler_spec_max_replicas{namespace=~"pharmapp.*"}
  )
  ```
- **Descripción**: Calcula el porcentaje de utilización del límite de réplicas por HPA. Umbrales de color: verde (<70%), amarillo (70-90%), rojo (>90%). Permite identificar de un vistazo qué servicios están más cerca de saturar su capacidad de escalado.

---

## 2. Dashboard: Microservicios

Los tres dashboards de microservicio (MS-USERS, MS-INVENTORY, MS-QUALITY) comparten exactamente la misma estructura de paneles. La única diferencia entre ellos es el valor del label `job` en las queries de métricas de aplicación:

| Dashboard | job en queries de prom-client |
|-----------|-------------------------------|
| MS-USERS | `job="ms-users"` |
| MS-INVENTORY | `job="ms-inventory"` |
| MS-QUALITY | `job="ms-quality"` |

> Los paneles de recursos de infraestructura (CPU/RAM por pod) utilizan el nombre del pod como selector, que se extrae automáticamente del label `pod` provisto por cAdvisor al scrapear el kubelet.

La documentación detallada a continuación corresponde al dashboard **MS-USERS**. Para los demás microservicios, la lógica de cada panel es idéntica.

---

### 2.1 Sección: KPIs — Snapshot actual

Fila de seis paneles tipo **Stat** que muestran el estado actual del microservicio. Actúan como resumen ejecutivo del servicio.

![KPIs Snapshot MS-USERS](./imgs/Dashboards/User%20KPIs%20Snap%20Shot%20Actual.png)

#### Panel 1: Requests / segundo (5m)
- **Tipo**: Stat (con sparkline)
- **Fuente**: NestJS prom-client (`app_requests_total`)
- **Query**:
  ```promql
  sum(rate(app_requests_total{job="ms-users"}[5m]))
  ```
- **Descripción**: Tasa de solicitudes procesadas por el microservicio en los últimos 5 minutos, expresada en req/s. `app_requests_total` es un contador que incrementa con cada request recibido por el microservicio. El `rate()` calcula la tasa de cambio por segundo.

#### Panel 2: Latencia p95 (5m)
- **Tipo**: Stat (con sparkline)
- **Fuente**: NestJS prom-client (`app_request_duration_seconds_bucket`)
- **Query**:
  ```promql
  histogram_quantile(0.95,
    sum by(le)(rate(app_request_duration_seconds_bucket{job="ms-users"}[5m]))
  )
  ```
- **Descripción**: Percentil 95 de latencia: el 95% de las solicitudes se completan en menos de este tiempo. El histograma `app_request_duration_seconds_bucket` registra en qué bucket cae cada request. Umbrales de color: verde (<0.5s), amarillo (0.5s–1s), rojo (>1s).

#### Panel 3: Errores / segundo (5m)
- **Tipo**: Stat (con sparkline)
- **Fuente**: NestJS prom-client (`app_errors_total`)
- **Query**:
  ```promql
  sum(rate(app_errors_total{job="ms-users"}[5m]))
  ```
- **Descripción**: Tasa de solicitudes que terminaron en error por segundo. `app_errors_total` es un contador que solo incrementa ante fallos. Si no hay errores recientes, la métrica no existirá en Prometheus y el panel mostrará "No data" (comportamiento esperado).

#### Panel 4: Requests (última 1h)
- **Tipo**: Stat
- **Fuente**: NestJS prom-client (`app_requests_total`)
- **Query**:
  ```promql
  sum(increase(app_requests_total{job="ms-users"}[1h]))
  ```
- **Descripción**: Número absoluto de solicitudes procesadas en la última hora. Usa `increase()` en lugar de `rate()` para obtener un conteo acumulado en el periodo, no una tasa.

#### Panel 5: CPU actual (cores)
- **Tipo**: Stat (con sparkline)
- **Fuente**: cAdvisor (job: `kubernetes-cadvisor`)
- **Query**:
  ```promql
  sum(rate(container_cpu_usage_seconds_total{
    job="kubernetes-cadvisor",
    namespace="pharmapp-dev",
    pod=~"ms-users.*",
    container!=""
  }[5m]))
  ```
- **Descripción**: Consumo actual de CPU en cores del pod de ms-users. Proviene de cAdvisor integrado en el kubelet, no de la aplicación misma.

#### Panel 6: RAM actual
- **Tipo**: Stat (con sparkline)
- **Fuente**: cAdvisor (job: `kubernetes-cadvisor`)
- **Query**:
  ```promql
  sum(container_memory_working_set_bytes{
    job="kubernetes-cadvisor",
    namespace="pharmapp-dev",
    pod=~"ms-users.*",
    container!=""
  })
  ```
- **Descripción**: Memoria working set actual del pod de ms-users. Como en el dashboard de cluster, se usa working set por ser la métrica que Kubernetes considera para decisiones de OOM (Out of Memory).

---

### 2.2 Sección: Tráfico y Salud HTTP

Cuatro paneles que detallan el comportamiento del tráfico a nivel de endpoint individual.

![Requests y Errores por endpoint](./imgs/Dashboards/User%20Requests%20y%20Errores%20por%20endpoint.png)

#### Panel 7: Requests y Errores por endpoint
- **Tipo**: Timeseries
- **Fuente**: NestJS prom-client (`app_requests_total`, `app_errors_total`)
- **Queries**:
  - Requests por endpoint:
    ```promql
    sum by(pattern)(rate(app_requests_total{job="ms-users"}[5m]))
    ```
  - Errores por endpoint:
    ```promql
    sum by(pattern)(rate(app_errors_total{job="ms-users"}[5m]))
    ```
- **Descripción**: Evolución temporal del tráfico desglosado por endpoint (label `pattern`). Permite identificar qué operaciones generan más carga y cuáles producen errores. Los errores se representan como líneas rojas superpuestas sobre las de requests.

![Latencia, Error rate y Top endpoints](./imgs/Dashboards/Users%20Latencia%2C%20Error%20rate%20y%20top%20latencia%20endpoints.png)

#### Panel 8: Latencia p95 / p50 por endpoint
- **Tipo**: Timeseries
- **Fuente**: NestJS prom-client (`app_request_duration_seconds_bucket`)
- **Queries** (una por percentil y endpoint):
  - p95:
    ```promql
    histogram_quantile(0.95,
      sum by(pattern, le)(rate(app_request_duration_seconds_bucket{job="ms-users"}[5m]))
    )
    ```
  - p50:
    ```promql
    histogram_quantile(0.50,
      sum by(pattern, le)(rate(app_request_duration_seconds_bucket{job="ms-users"}[5m]))
    )
    ```
- **Descripción**: Muestra la distribución de latencia (p95 y mediana/p50) para cada endpoint. Comparar p95 vs p50 revela si la latencia alta es generalizada o si corresponde a casos extremos. El umbral rojo en 2s indica la zona crítica.

#### Panel 9: Error rate (%) por endpoint
- **Tipo**: Timeseries
- **Fuente**: NestJS prom-client (`app_errors_total`, `app_requests_total`)
- **Query**:
  ```promql
  100 * sum by(pattern)(rate(app_errors_total{job="ms-users"}[5m]))
  /
  clamp_min(
    sum by(pattern)(rate(app_requests_total{job="ms-users"}[5m])),
    0.001
  )
  ```
- **Descripción**: Porcentaje de errores por endpoint. Permite identificar qué operaciones específicas presentan degradación. `clamp_min` evita divisiones por cero cuando un endpoint no ha recibido tráfico.

#### Panel 12: Top endpoints: Latencia p95
- **Tipo**: Barchart (snapshot instantáneo)
- **Fuente**: NestJS prom-client (`app_request_duration_seconds_bucket`)
- **Query**:
  ```promql
  sort_desc(
    histogram_quantile(0.95,
      sum by(pattern, le)(rate(app_request_duration_seconds_bucket{job="ms-users"}[5m]))
    )
  )
  ```
- **Descripción**: Ranking instantáneo de los endpoints con mayor latencia p95. Permite identificar de forma inmediata cuál operación es el cuello de botella en el momento actual.

---

### 2.3 Sección: Recursos del Microservicio

Dos paneles tipo **Timeseries** con la evolución histórica de consumo de infraestructura del pod del microservicio.

![RAM y CPU por pod - MS-USERS](./imgs/Dashboards/User%20RAM-CPU%20por%20Pod.png)

#### Panel 10: CPU por pod
- **Tipo**: Timeseries
- **Fuente**: cAdvisor (job: `kubernetes-cadvisor`)
- **Query**:
  ```promql
  sum by(pod)(
    rate(container_cpu_usage_seconds_total{
      job="kubernetes-cadvisor",
      namespace="pharmapp-dev",
      pod=~"ms-users.*",
      container!=""
    }[5m])
  )
  ```
- **Descripción**: Evolución del consumo de CPU en cores del pod de ms-users. Útil para detectar picos de procesamiento correlacionados con picos de tráfico observados en los paneles de la sección anterior.

#### Panel 11: RAM por pod
- **Tipo**: Timeseries
- **Fuente**: cAdvisor (job: `kubernetes-cadvisor`)
- **Query**:
  ```promql
  sum by(pod)(
    container_memory_working_set_bytes{
      job="kubernetes-cadvisor",
      namespace="pharmapp-dev",
      pod=~"ms-users.*",
      container!=""
    }
  )
  ```
- **Descripción**: Evolución de la memoria usada por el pod. Un crecimiento sostenido sin estabilizarse puede indicar un memory leak en la aplicación.

---

### 2.4 Sección: Distribución de Latencia (Heatmap)

![Distribución de Latencia - MS-USERS](./imgs/Dashboards/User-Distribucion%20Latencia.png)

#### Panel 13: Distribución de latencia de requests (Heatmap)
- **Tipo**: Heatmap
- **Fuente**: NestJS prom-client (`app_request_duration_seconds_bucket`)
- **Query**:
  ```promql
  sum by(le)(
    rate(app_request_duration_seconds_bucket{job="ms-users"}[5m])
  )
  ```
- **Descripción**: Visualiza la distribución completa de latencias en el tiempo. El eje Y representa los buckets de latencia (`[0.01s, 0.05s, 0.1s, 0.3s, 0.5s, 1s, 2s, 5s]`) y el color indica la densidad de requests en ese rango. Permite detectar bimodalidades (dos grupos de latencia distintos) o degradaciones progresivas que los percentiles pueden ocultar.

---

## 3. Evidencias: MS-INVENTORY

### Vista completa

![Dashboard MS-INVENTORY](./imgs/Dashboards/Dashboard%20Inventory.png)

### KPIs: Snapshot actual

![KPIs Snapshot MS-INVENTORY](./imgs/Dashboards/Kpis%20snapshot%20Inventory.png)

### Tráfico y Salud HTTP

![Requests, Errores y Latencia - Inventory](./imgs/Dashboards/Inventory%20Request%20y%20error%20y%20latencia.png)

![Error Rate y Top Endpoints - Inventory](./imgs/Dashboards/Inventory%20Error%20Rate%20y%20Top%20Endpoint.png)

### Recursos del Microservicio

![CPU y RAM por Pod - Inventory](./imgs/Dashboards/Inventory%20CPU%20Y%20RAM%20por%20Pod.png)

### Distribución de Latencia

![Distribución de Latencia - Inventory](./imgs/Dashboards/Inventory%20Distribucion%20de%20Latencia.png)

---

## 4. Evidencias: MS-QUALITY

### Vista completa

![Dashboard MS-QUALITY](./imgs/Dashboards/Dashboard%20Quality.png)

### KPIs: Snapshot actual

![KPIs Snapshot MS-QUALITY](./imgs/Dashboards/KpiS%20Snapshop%20Quality.png)

### Tráfico y Salud HTTP

![Requests y Errores - Quality](./imgs/Dashboards/Quality%20Request%20y%20Errores.png)

![Latencia p95/p50 por Endpoint - Quality](./imgs/Dashboards/Quality%20Latencia%20Endpints.png)

![Error Rate y Top Endpoints - Quality](./imgs/Dashboards/Quality%20Error%20rate%20y%20latencia%20endpoints.png)

### Recursos del Microservicio

![RAM y CPU por Pod - Quality](./imgs/Dashboards/Quality%20Ram%20y%20CPU%20por%20pod.png)

### Distribución de Latencia

![Distribución de Latencia - Quality](./imgs/Dashboards/Quality%20Distirbicion%20latencia.png)
