# Diagramas de Flujo — Observabilidad Pharm USAC SA

## Flujo de Métricas

El siguiente diagrama muestra cómo Prometheus recolecta métricas de los microservicios y del clúster de Kubernetes, y cómo Grafana las visualiza en tiempo real. Cada microservicio expone un endpoint `/metrics` en el puerto 9090 que Prometheus consulta cada 15 segundos. Adicionalmente, kube-state-metrics provee información sobre el estado de los objetos de Kubernetes y node-exporter provee métricas de los nodos del clúster. Grafana consume todos estos datos desde Prometheus como datasource para construir dashboards y configurar alertas.

```mermaid
flowchart TD
    A([Inicio]) --> B[Microservicio genera métrica]
    B --> C[Expone endpoint /metrics\nen puerto 9090]
    C --> D{¿Prometheus detecta\nel target?}
    D -->|No| E[Target en estado DOWN\nen Prometheus]
    D -->|Sí| F[Prometheus scrapea\ncada 15 segundos]
    F --> G[Almacena en TSDB\nPVC 10Gi]
    G --> H{¿Métrica supera\numbral de alerta?}
    H -->|Sí| I[Grafana dispara alerta]
    H -->|No| J[Grafana visualiza\nen dashboard]
    I --> J
    J --> K([Fin])
```

---

## Flujo de Logs

El siguiente diagrama muestra cómo los logs generados por los microservicios llegan hasta Kibana para su visualización y análisis. Winston genera logs estructurados en formato JSON por stdout en cada microservicio. Fluent Bit corre como DaemonSet en cada nodo del clúster, captura esos logs automáticamente, los parsea para extraer los campos estructurados y los envía a Elasticsearch donde se indexan en índices diarios con el formato `pharm-logs-YYYY.MM.DD`. Kibana permite explorar, filtrar y visualizar esos logs en tiempo real mediante dashboards y búsquedas guardadas.

```mermaid
flowchart TD
    A([Inicio]) --> B[Microservicio ejecuta\nuna operación]
    B --> C[Winston genera log\nJSON estructurado\ntimestamp, level, service\nmessage, traceId]
    C --> D[Log sale por stdout\ndel contenedor]
    D --> E[Kubernetes guarda log en\n/var/log/containers]
    E --> F[Fluent Bit detecta\nnuevo log en el nodo]
    F --> G{¿El contenedor es\nms-users, ms-inventory\no ms-quality?}
    G -->|No| H[Log ignorado\npor configuración\ndel INPUT]
    G -->|Sí| I[Fluent Bit parsea el log\ny extrae campos JSON\nlevel, service, message\ntimestamp, traceId]
    I --> J[Fluent Bit envía\na Elasticsearch]
    J --> K{¿Elasticsearch\nrecibe el log?}
    K -->|No| L[Fluent Bit reintenta\nenvío automáticamente]
    L --> J
    K -->|Sí| M[Elasticsearch indexa\nen pharm-logs-YYYY.MM.DD\nPVC 20Gi]
    M --> N[Log disponible\nen Kibana]
    N --> O([Fin])
```


--- 

## Flujo del Pipeline de Observabilidad CI/CD

El siguiente diagrama muestra cómo el pipeline de GitHub Actions detecta cambios en la infraestructura de observabilidad y los despliega automáticamente en el clúster de GKE. El pipeline solo se activa cuando hay modificaciones en la carpeta `k8s/observabilidad/`, evitando despliegues innecesarios en pushes de código de los microservicios.

```mermaid
flowchart TD
    A([Inicio]) --> B[Push a rama develop]
    B --> C{¿Hay cambios en\nk8s/observabilidad/**?}
    C -->|No| D[Pipeline no se activa\nFin]
    C -->|Sí| E[GitHub Actions\nactiva el workflow]
    E --> F[Autenticar en GCP\ncon GCP_SA_KEY]
    F --> G{¿Autenticación\nexitosa?}
    G -->|No| H[Pipeline falla\nError de credenciales]
    G -->|Sí| I[Configurar kubectl\ncon credenciales de GKE]
    I --> J[Aplicar manifiestos\nkubectl apply]
    J --> K[Verificar despliegue\nkubectl rollout status]
    K --> L{¿Todos los deployments\nestán Running?}
    L -->|No| M[Pipeline falla\nTimeout o error]
    L -->|Sí| N[Pipeline exitoso]
    N --> O([Fin])
```