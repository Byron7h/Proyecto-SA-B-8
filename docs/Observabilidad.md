# Observabilidad — Pharm USAC SA - G8

## Estructura de carpetas


```
k8s/observabilidad/
├── namespace.yaml
├── prometheus/
│   ├── clusterrole.yaml
│   ├── clusterrolebinding.yaml
│   ├── configmap.yaml
│   ├── deployment.yaml
│   ├── pvc.yaml
│   ├── service.yaml
│   └── serviceaccount.yaml
├── grafana/
│   ├── configmap.yaml
│   ├── deployment.yaml
│   ├── pvc.yaml
│   └── service.yaml
├── elasticsearch/
│   ├── configmap.yaml
│   ├── deployment.yaml
│   ├── pvc.yaml
│   ├── service.yaml
│   └── serviceaccount.yaml
├── fluent-bit/
│   ├── clusterrole.yaml
│   ├── clusterrolebinding.yaml
│   ├── configmap.yaml
│   ├── daemonset.yaml
│   └── serviceaccount.yaml
├── kibana/
│   ├── configmap.yaml
│   ├── deployment.yaml
│   └── service.yaml
└── kube-state-metrics/
    ├── clusterrole.yaml
    ├── clusterrolebinding.yaml
    ├── deployment.yaml
    ├── service.yaml
    └── serviceaccount.yaml
```

---

## Namespace

### `namespace.yaml`
Define el namespace `observability` donde se despliegan todos los componentes del stack de monitoreo y logging. Separarlo en su propio namespace evita interferencias con los namespaces `pharmapp-dev`.

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: observability
```

---

## Prometheus

### `prometheus/serviceaccount.yaml`
Define la identidad con la que corre Prometheus dentro del clúster. Kubernetes usa esta identidad para aplicar los permisos definidos en el ClusterRole.

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: prometheus
  namespace: observability

```

### `prometheus/clusterrole.yaml`
Define los permisos que tiene Prometheus para leer recursos del clúster como pods, nodos, servicios y endpoints. Sin estos permisos Prometheus no puede descubrir ni scrapear los targets automáticamente.

Aspectos importantes:
- Los permisos son a nivel de clúster, no solo del namespace de observabilidad
- Incluye acceso a `/metrics` como recurso no-resource URL
- Cubre recursos de networking para descubrimiento de servicios

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: prometheus
rules:
- apiGroups: [ "" ]
  resources:
  - nodes
  - nodes/proxy
  - services
  - endpoints
  - pods
  verbs: [ "get", "list", "watch" ]
- apiGroups: [ "extensions", "networking.k8s.io" ]
  resources:
  - ingresses
  verbs: [ "get", "list", "watch" ]
- nonResourceURLs: [ "/metrics" ]
  verbs: [ "get" ]

```

### `prometheus/clusterrolebinding.yaml`
Enlaza el ClusterRole con el ServiceAccount de Prometheus. Sin este binding los permisos definidos en el ClusterRole no tienen efecto.

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: prometheus
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: prometheus
subjects:
- kind: ServiceAccount
  name: prometheus
  namespace: observability
```

### `prometheus/configmap.yaml`
Contiene la configuración principal de Prometheus.Define los jobs de scraping y los intervalos de recolección de métricas.

Aspectos importantes:
- `scrape_interval: 15s` — Prometheus recolecta métricas cada 15 segundos
- Job `kubernetes-nodes` — usa HTTPS con token de autenticación para acceder a los nodos de GKE correctamente
- Jobs `ms-users`, `ms-inventory`, `ms-quality` — apuntan directamente a los services de métricas de cada microservicio en el puerto 9090
- Job `kube-state-metrics` — recolecta métricas del estado de los objetos de Kubernetes como deployments, pods y HPAs.

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: prometheus-config
  namespace: observability
data:
  prometheus.yml: |
    global:
      scrape_interval: 15s
      evaluation_interval: 15s

    scrape_configs:
      - job_name: 'prometheus'
        static_configs:
          - targets: ['localhost:9090']

      - job_name: 'kubernetes-nodes'
        scheme: https
        tls_config:
          ca_file: /var/run/secrets/kubernetes.io/serviceaccount/ca.crt
          insecure_skip_verify: true
        bearer_token_file: /var/run/secrets/kubernetes.io/serviceaccount/token
        kubernetes_sd_configs:
          - role: node
        relabel_configs:
          - action: labelmap
            regex: __meta_kubernetes_node_label_(.+)
          - target_label: __address__
            replacement: kubernetes.default.svc:443
          - source_labels: [__meta_kubernetes_node_name]
            regex: (.+)
            target_label: __metrics_path__
            replacement: /api/v1/nodes/${1}/proxy/metrics

      - job_name: 'kubernetes-pods'
        kubernetes_sd_configs:
          - role: pod
            namespaces:
              names:
                - pharmapp-dev
        relabel_configs:
          - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
            action: keep
            regex: true
          - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_path]
            action: replace
            target_label: __metrics_path__
            regex: (.+)
          - source_labels: [__address__, __meta_kubernetes_pod_annotation_prometheus_io_port]
            action: replace
            regex: ([^:]+)(?::\d+)?;(\d+)
            replacement: $1:$2
            target_label: __address__

      - job_name: 'ms-users'
        static_configs:
          - targets: ['ms-users-metrics.pharmapp-dev.svc.cluster.local:9090']

      - job_name: 'ms-inventory'
        static_configs:
          - targets: ['ms-inventory-metrics.pharmapp-dev.svc.cluster.local:9090']

      - job_name: 'ms-quality'
        static_configs:
          - targets: ['ms-quality-metrics.pharmapp-dev.svc.cluster.local:9090']

      - job_name: 'kube-state-metrics'
        static_configs:
          - targets: ['kube-state-metrics.observability.svc.cluster.local:8080']

```


### `prometheus/pvc.yaml`
Disco persistente de 10Gi para almacenar el historial de métricas de Prometheus. Sin este PVC los datos se pierden al reiniciar el pod.

Aspectos importantes:
- `storageClassName: standard-rwo` — disco balanceado de GCP
- `accessModes: ReadWriteOnce` — solo un pod puede montarlo a la vez
- Retención configurada en 15 días en el deployment

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: prometheus-pvc
  namespace: observability
spec:
  accessModes:
  - ReadWriteOnce
  storageClassName: standard-rwo
  resources:
    requests:
      storage: 10Gi ## Recursos asignados a Prometheus

```

### `prometheus/deployment.yaml`
Despliega el pod de Prometheus en el clúster.

Aspectos importantes:
- `strategy: Recreate` — evita conflictos de RWO al reiniciar, elimina el pod viejo antes de crear el nuevo
- `securityContext: runAsUser: 65534` — Prometheus corre como usuario no root para poder escribir en el PVC correctamente.
- `--storage.tsdb.retention.time=15d` — retención de 15 días de métricas
- `--web.enable-lifecycle` — permite recargar configuración sin reiniciar

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: prometheus
  namespace: observability
  labels:
    app: prometheus
spec:
  replicas: 1
  strategy:
    type: Recreate
  selector:
    matchLabels:
      app: prometheus
  template:
    metadata:
      labels:
        app: prometheus
    spec:
      serviceAccountName: prometheus
      securityContext:
        fsGroup: 65534
        runAsUser: 65534
        runAsNonRoot: true
      containers:
      - name: prometheus
        image: prom/prometheus:latest
        args:
        - "--config.file=/etc/prometheus/prometheus.yml"
        - "--storage.tsdb.path=/prometheus"
        - "--storage.tsdb.retention.time=15d"
        - "--web.enable-lifecycle"
        ports:
        - containerPort: 9090
          name: web
        volumeMounts:
        - name: prometheus-config
          mountPath: /etc/prometheus
        - name: prometheus-storage
          mountPath: /prometheus
        resources:
          requests:
            cpu: 200m
            memory: 512Mi
          limits:
            cpu: 500m
            memory: 1Gi
      volumes:
      - name: prometheus-config
        configMap:
          name: prometheus-config
      - name: prometheus-storage
        persistentVolumeClaim:
          claimName: prometheus-pvc

```

### `prometheus/service.yaml`
Expone Prometheus dentro del clúster como ClusterIP. No necesita IP pública ya que solo Grafana lo consume internamente.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: prometheus
  namespace: observability
  labels:
    app: prometheus
spec:
  selector:
    app: prometheus
  ports:
  - name: web
    port: 9090
    targetPort: 9090
  type: ClusterIP

```

---

## Grafana

### `grafana/configmap.yaml`
Configura Prometheus como datasource por defecto en Grafana mediante provisioning automático. Al iniciar, Grafana lee este archivo y conecta automáticamente con Prometheus sin configuración manual.

Aspectos importantes:
- `isDefault: true` — Prometheus queda seleccionado por defecto en todos los dashboards
- La URL apunta al service interno de Prometheus dentro del clúster

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: grafana-datasources
  namespace: observability
data:
  datasources.yaml: |
    apiVersion: 1
    datasources:
    - name: Prometheus
      type: prometheus
      url: http://prometheus.observability.svc.cluster.local:9090
      isDefault: true
      editable: true
```

### `grafana/pvc.yaml`
Disco persistente de 5Gi para almacenar dashboards y configuración de Grafana. Los dashboards creados por el equipo persisten aunque el pod se reinicie.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: grafana-pvc
  namespace: observability
spec:
  accessModes:
  - ReadWriteOnce
  storageClassName: standard-rwo
  resources:
    requests:
      storage: 5Gi ## Recursos asignados a Grafana
```

### `grafana/deployment.yaml`
Despliega el pod de Grafana en el clúster.

Aspectos importantes:
- `strategy: Recreate` — evita conflictos de RWO al reiniciar
- `securityContext: runAsUser: 472` — usuario oficial de Grafana en Docker
- `GF_USERS_ALLOW_SIGN_UP: false` — desactiva el registro de nuevos usuarios
- Monta el PVC en `/var/lib/grafana` para persistencia de dashboards
- Monta el configmap de datasources en `/etc/grafana/provisioning/datasources`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: grafana
  namespace: observability
  labels:
    app: grafana
spec:
  replicas: 1
  strategy:
    type: Recreate
  selector:
    matchLabels:
      app: grafana
  template:
    metadata:
      labels:
        app: grafana
    spec:
      securityContext:
        fsGroup: 472
        runAsUser: 472
        runAsNonRoot: true
      containers:
      - name: grafana
        image: grafana/grafana:latest
        ports:
        - containerPort: 3000
          name: web
        env:
        - name: GF_SECURITY_ADMIN_USER
          value: "pharm-admin-g8"
        - name: GF_SECURITY_ADMIN_PASSWORD
          value: "PharmG8-2026@"
        - name: GF_USERS_ALLOW_SIGN_UP
          value: "false"
        volumeMounts:
        - name: grafana-storage
          mountPath: /var/lib/grafana
        - name: grafana-datasources
          mountPath: /etc/grafana/provisioning/datasources
        resources:
          requests:
            cpu: 100m
            memory: 256Mi
          limits:
            cpu: 300m
            memory: 512Mi
      volumes:
      - name: grafana-storage
        persistentVolumeClaim:
          claimName: grafana-pvc
      - name: grafana-datasources
        configMap:
          name: grafana-datasources

```

### `grafana/service.yaml`
Expone Grafana con IP pública mediante LoadBalancer de GKE en el puerto 3000. Accesible desde internet para visualización de métricas por el equipo.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: grafana
  namespace: observability
  labels:
    app: grafana
spec:
  selector:
    app: grafana
  ports:
  - name: web
    port: 3000
    targetPort: 3000
  type: LoadBalancer
```

---

## Elasticsearch

### `elasticsearch/serviceaccount.yaml`
Define la identidad con la que corre Elasticsearch dentro del clúster.

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: elasticsearch
  namespace: observability

```

### `elasticsearch/configmap.yaml`
Contiene la configuración principal de Elasticsearch.

Aspectos importantes:
- `discovery.type: single-node` — configurado como nodo único, no requiere configuración de cluster multi-nodo
- `xpack.security.enabled: false` — seguridad deshabilitada para simplificar la integración con Kibana y Fluent Bit en entorno de desarrollo

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: elasticsearch-config
  namespace: observability
data:
  elasticsearch.yml: |
    cluster.name: pharm-logs
    network.host: 0.0.0.0
    discovery.type: single-node
    xpack.security.enabled: false
    xpack.monitoring.collection.enabled: false
```

### `elasticsearch/pvc.yaml`
Disco persistente de 20Gi para almacenar todos los logs indexados. Es el PVC más grande del stack porque acumula logs de todos los microservicios.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: elasticsearch-pvc
  namespace: observability
spec:
  accessModes:
  - ReadWriteOnce
  storageClassName: standard-rwo
  resources:
    requests:
      storage: 20Gi ## Recursos asignados a Elasticsearch

```

### `elasticsearch/deployment.yaml`
Despliega el pod de Elasticsearch en el clúster.

Aspectos importantes:
- `strategy: Recreate` — evita conflictos de RWO al reiniciar
- `initContainer fix-permissions` — ajusta permisos del directorio de datos para que Elasticsearch pueda escribir correctamente
- `initContainer increase-vm-max-map` — aumenta el límite del sistema operativo requerido por Elasticsearch para funcionar correctamente en Kubernetes
- `ES_JAVA_OPTS: -Xms2g -Xmx2g` — heap de Java limitado a 2GB para controlar el uso de memoria en el clúster

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: elasticsearch
  namespace: observability
  labels:
    app: elasticsearch
spec:
  replicas: 1
  strategy:
    type: Recreate
  selector:
    matchLabels:
      app: elasticsearch
  template:
    metadata:
      labels:
        app: elasticsearch
    spec:
      serviceAccountName: elasticsearch
      initContainers:
      - name: fix-permissions
        image: busybox
        command: [ "sh", "-c", "chown -R 1000:1000 /usr/share/elasticsearch/data" ]
        volumeMounts:
        - name: elasticsearch-storage
          mountPath: /usr/share/elasticsearch/data
      - name: increase-vm-max-map
        image: busybox
        command: [ "sysctl", "-w", "vm.max_map_count=262144" ]
        securityContext:
          privileged: true
      containers:
      - name: elasticsearch
        image: docker.elastic.co/elasticsearch/elasticsearch:8.12.0
        ports:
        - containerPort: 9200
          name: http
        - containerPort: 9300
          name: transport
        env:
        - name: discovery.type
          value: "single-node"
        - name: ES_JAVA_OPTS
          value: "-Xms2g -Xmx2g"
        - name: xpack.security.enabled
          value: "false"
        volumeMounts:
        - name: elasticsearch-storage
          mountPath: /usr/share/elasticsearch/data
        - name: elasticsearch-config
          mountPath: /usr/share/elasticsearch/config/elasticsearch.yml
          subPath: elasticsearch.yml
        resources:
          requests:
            cpu: 500m
            memory: 2Gi
          limits:
            cpu: 1000m
            memory: 4Gi
      volumes:
      - name: elasticsearch-storage
        persistentVolumeClaim:
          claimName: elasticsearch-pvc
      - name: elasticsearch-config
        configMap:
          name: elasticsearch-config

```

### `elasticsearch/service.yaml`
Expone Elasticsearch dentro del clúster como ClusterIP en los puertos 9200 (HTTP) y 9300 (transporte interno). No necesita IP pública ya que solo Fluent Bit y Kibana lo consumen internamente.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: elasticsearch
  namespace: observability
  labels:
    app: elasticsearch
spec:
  selector:
    app: elasticsearch
  ports:
  - name: http
    port: 9200
    targetPort: 9200
  - name: transport
    port: 9300
    targetPort: 9300
  type: ClusterIP

```

---

## Fluent Bit

### `fluent-bit/serviceaccount.yaml`
Define la identidad con la que corren los pods de Fluent Bit en cada nodo.

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: fluent-bit
  namespace: observability

```

### `fluent-bit/clusterrole.yaml`
Define los permisos para que Fluent Bit pueda leer información de pods y namespaces desde la API de Kubernetes, necesario para enriquecer los logs con metadata del clúster.

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: fluent-bit
rules:
- apiGroups: [ "" ]
  resources:
  - namespaces
  - pods
  - pods/logs
  verbs: [ "get", "list", "watch" ]

```

### `fluent-bit/clusterrolebinding.yaml`
Enlaza el ClusterRole con el ServiceAccount de Fluent Bit.

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: fluent-bit
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: fluent-bit
subjects:
- kind: ServiceAccount
  name: fluent-bit
  namespace: observability

```

### `fluent-bit/configmap.yaml`
Configuración principal de Fluent Bit que define el pipeline de recolección, procesamiento y envío de logs.

Aspectos importantes:
- `[INPUT] tail` — lee logs de los archivos de contenedores en `/var/log/containers` filtrando únicamente los del namespace `pharmapp-dev`
- `[FILTER] kubernetes` — enriquece cada log con metadata del pod como nombre, namespace y labels
- `[FILTER] grep` — filtra únicamente los logs de ms-users, ms-inventory y ms-quality descartando el resto de microservicios
- `[OUTPUT] es` — envía los logs a Elasticsearch usando formato Logstash que genera índices diarios con el formato `pharm-logs-YYYY.MM.DD`
- `Logstash_Format On` y sin `Index` fijo — usar ambos simultáneamente causaba conflicto de indexación, se usa solo Logstash format

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
    name: fluent-bit-config
    namespace: observability

data:
    fluent-bit.conf: |
        [SERVICE]
            Flush         1
            Log_Level     info
            Daemon        off
            Parsers_File  parsers.conf

        [INPUT]
            Name              tail
            Tag               kube.*
            Path              /var/log/containers/ms-users*_pharmapp-dev_*.log,/var/log/containers/ms-inventory*_pharmapp-dev_*.log,/var/log/containers/ms-quality*_pharmapp-dev_*.log
            Parser            docker
            DB                /var/log/flb_kube3.db
            Mem_Buf_Limit     50MB
            Skip_Long_Lines   On
            Refresh_Interval  5

        [FILTER]
            Name                kubernetes
            Match               kube.*
            Kube_URL            https://kubernetes.default.svc:443
            Kube_CA_File        /var/run/secrets/kubernetes.io/serviceaccount/ca.crt
            Kube_Token_File     /var/run/secrets/kubernetes.io/serviceaccount/token
            Merge_Log           On
            Keep_Log            On
            K8S-Logging.Parser  On
            K8S-Logging.Exclude Off

        # Extrae prefijo container runtime y deja solo JSON en log
        [FILTER]
            Name         parser
            Match        kube.*
            Key_Name     log
            Parser       extract_json
            Reserve_Data On
            Preserve_Key Off

        # Convierte JSON string a campos estructurados
        [FILTER]
            Name         parser
            Match        kube.*
            Key_Name     log
            Parser       json_parser
            Reserve_Data On
            Preserve_Key Off

        [OUTPUT]
            Name                es
            Match               kube.*
            Host                elasticsearch.observability.svc.cluster.local
            Port                9200
            Logstash_Format     On
            Logstash_Prefix     pharm-logs
            Suppress_Type_Name  On
            Retry_Limit         False
            tls                 Off
            tls.verify          Off

    parsers.conf: |
        [PARSER]
            Name        docker
            Format      json
            Time_Key    time
            Time_Format %Y-%m-%dT%H:%M:%S.%L
            Time_Keep   On

        # Extrae:
        # 2026-04-26T23:10:00.926203524Z stdout F {...json...}
        [PARSER]
            Name        extract_json
            Format      regex
            Regex       ^(?<time>[^ ]+)\s+(stdout|stderr)\s+[FP]\s+(?<log>\{.*\})$
            Time_Key    time
            Time_Format %Y-%m-%dT%H:%M:%S.%L
            Time_Keep   On

        # Parsea el JSON interno
        [PARSER]
            Name        json_parser
            Format      json
            Time_Key    timestamp
            Time_Format %Y-%m-%dT%H:%M:%S.%LZ
            Time_Keep   On

```

### `fluent-bit/daemonset.yaml`
Despliega Fluent Bit como DaemonSet, garantizando que corra un pod en cada nodo del clúster automáticamente.

Aspectos importantes:
- Al ser DaemonSet con 4 nodos se crean 4 pods de Fluent Bit automáticamente
- Monta `/var/log` del nodo para acceder a los logs de todos los contenedores
- Monta `/var/lib/docker/containers` en modo readOnly para los logs de Docker

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: fluent-bit
  namespace: observability
  labels:
    app: fluent-bit
spec:
  selector:
    matchLabels:
      app: fluent-bit
  template:
    metadata:
      labels:
        app: fluent-bit
    spec:
      serviceAccountName: fluent-bit
      tolerations:
      - key: node-role.kubernetes.io/master
        operator: Exists
        effect: NoSchedule
      containers:
      - name: fluent-bit
        image: fluent/fluent-bit:2.2
        ports:
        - containerPort: 2020
          name: http
        volumeMounts:
        - name: varlog
          mountPath: /var/log
        - name: varlibdockercontainers
          mountPath: /var/lib/docker/containers
          readOnly: true
        - name: fluent-bit-config
          mountPath: /fluent-bit/etc/
        resources:
          requests:
            cpu: 100m
            memory: 128Mi
          limits:
            cpu: 200m
            memory: 256Mi
      volumes:
      - name: varlog
        hostPath:
          path: /var/log
      - name: varlibdockercontainers
        hostPath:
          path: /var/lib/docker/containers
      - name: fluent-bit-config
        configMap:
          name: fluent-bit-config

```

---

## Kibana

### `kibana/configmap.yaml`
Configura la conexión de Kibana hacia Elasticsearch mediante la URL interna del clúster.

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: kibana-config
  namespace: observability
data:
  kibana.yml: |
    server.name: kibana
    server.host: "0.0.0.0"
    elasticsearch.hosts: ["http://elasticsearch.observability.svc.cluster.local:9200"]
    monitoring.enabled: false

```

### `kibana/deployment.yaml`
Despliega el pod de Kibana en el clúster.

Aspectos importantes:
- Kibana no necesita PVC propio porque guarda sus dashboards y configuración directamente en Elasticsearch en un índice especial llamado `.kibana`
- La variable `ELASTICSEARCH_HOSTS` apunta al service interno de Elasticsearch

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: kibana
  namespace: observability
  labels:
    app: kibana
spec:
  replicas: 1
  selector:
    matchLabels:
      app: kibana
  template:
    metadata:
      labels:
        app: kibana
    spec:
      containers:
      - name: kibana
        image: docker.elastic.co/kibana/kibana:8.12.0
        ports:
        - containerPort: 5601
          name: web
        env:
        - name: ELASTICSEARCH_HOSTS
          value: "http://elasticsearch.observability.svc.cluster.local:9200"
        - name: SERVER_NAME
          value: "kibana"
        volumeMounts:
        - name: kibana-config
          mountPath: /usr/share/kibana/config/kibana.yml
          subPath: kibana.yml
        resources:
          requests:
            cpu: 200m
            memory: 512Mi
          limits:
            cpu: 500m
            memory: 1Gi
      volumes:
      - name: kibana-config
        configMap:
          name: kibana-config

```

### `kibana/service.yaml`
Expone Kibana con IP pública mediante LoadBalancer de GKE en el puerto 5601. Accesible desde internet para visualización y análisis de logs por el equipo.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: kibana
  namespace: observability
  labels:
    app: kibana
spec:
  selector:
    app: kibana
  ports:
  - name: web
    port: 5601
    targetPort: 5601
  type: LoadBalancer

```

---


## Kube State Metrics

### `kube-state-metrics/serviceaccount.yaml`
Define la identidad con la que corre kube-state-metrics dentro del clúster.

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: kube-state-metrics
  namespace: observability

```

### `kube-state-metrics/clusterrole.yaml`
Define los permisos para leer el estado de todos los objetos de Kubernetes como deployments, pods, HPAs, PVCs y namespaces. Estos permisos son necesarios para convertir el estado de los objetos en métricas que Prometheus puede recolectar.

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: kube-state-metrics
rules:
- apiGroups: [ "" ]
  resources:
  - configmaps
  - secrets
  - nodes
  - pods
  - services
  - resourcequotas
  - replicationcontrollers
  - limitranges
  - persistentvolumeclaims
  - persistentvolumes
  - namespaces
  - endpoints
  verbs: [ "list", "watch" ]
- apiGroups: [ "apps" ]
  resources:
  - statefulsets
  - daemonsets
  - deployments
  - replicasets
  verbs: [ "list", "watch" ]
- apiGroups: [ "autoscaling" ]
  resources:
  - horizontalpodautoscalers
  verbs: [ "list", "watch" ]
- apiGroups: [ "batch" ]
  resources:
  - cronjobs
  - jobs
  verbs: [ "list", "watch" ]
- apiGroups: [ "storage.k8s.io" ]
  resources:
  - storageclasses
  verbs: [ "list", "watch" ]

```

### `kube-state-metrics/clusterrolebinding.yaml`
Enlaza el ClusterRole con el ServiceAccount de kube-state-metrics.

```yaml
kind: ClusterRoleBinding
metadata:
  name: kube-state-metrics
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: kube-state-metrics
subjects:
- kind: ServiceAccount
  name: kube-state-metrics
  namespace: observability

```

### `kube-state-metrics/deployment.yaml`
Despliega el pod de kube-state-metrics en el clúster.

Aspectos importantes:
- Expone métricas en el puerto 8080 que Prometheus scrapea cada 15 segundos
- Puerto 8081 expone métricas internas de telemetría del propio componente
- No requiere PVC porque no almacena datos, solo convierte estado en métricas en tiempo real

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: kube-state-metrics
  namespace: observability
  labels:
    app: kube-state-metrics
spec:
  replicas: 1
  selector:
    matchLabels:
      app: kube-state-metrics
  template:
    metadata:
      labels:
        app: kube-state-metrics
    spec:
      serviceAccountName: kube-state-metrics
      containers:
      - name: kube-state-metrics
        image: registry.k8s.io/kube-state-metrics/kube-state-metrics:v2.10.0
        ports:
        - containerPort: 8080
          name: http-metrics
        - containerPort: 8081
          name: telemetry
        resources:
          requests:
            cpu: 100m
            memory: 128Mi
          limits:
            cpu: 200m
            memory: 256Mi

```

### `kube-state-metrics/service.yaml`
Expone kube-state-metrics dentro del clúster como ClusterIP en los puertos 8080 y 8081. Solo Prometheus lo consume internamente.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: kube-state-metrics
  namespace: observability
  labels:
    app: kube-state-metrics
spec:
  selector:
    app: kube-state-metrics
  ports:
  - name: http-metrics
    port: 8080
    targetPort: 8080
  - name: telemetry
    port: 8081
    targetPort: 8081
  type: ClusterIP

```

---

## Modificaciones en Fase II

Para exponer las métricas de los microservicios hacia Prometheus fue necesario modificar los manifiestos existentes de Fase II y agregar nuevos services exclusivos para métricas.

### Estructura de archivos modificados y agregados


```
k8s/fase2/dev/
├── deployments/
│   ├── ms-users.yaml        <- modificado: puerto 9090 agregado
│   ├── ms-inventory.yaml    <-  modificado: puerto 9090 agregado
│   └── ms-quality.yaml      <- modificado: puerto 9090 agregado
└── services/
├── ms-users-metrics.yaml     <- nuevo
├── ms-inventory-metrics.yaml <- nuevo
└── ms-quality-metrics.yaml   <- nuevo
```

---

### Deployments modificados


Se agregó el puerto 9090 a cada deployment para que Prometheus pueda acceder al endpoint `/metrics` expuesto por cada microservicio. Sin este puerto declarado en el manifiesto, Kubernetes no enruta el tráfico hacia el proceso que escucha en ese puerto.

Aspecto importante:
- El puerto lleva el nombre `metrics` para que sea identificable en los ServiceMonitors y en la configuración de Prometheus


**`fase2/dev/deployments/ms-users.yaml`**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ms-users
  namespace: pharmapp-dev
  labels:
    app: ms-users
spec:
  replicas: 1
  selector:
    matchLabels:
      app: ms-users
  template:
    metadata:
      labels:
        app: ms-users
    spec:
      containers:
      - name: ms-users
        image: us-central1-docker.pkg.dev/sa-g8-490906/pharm-g8/ms-users:latest
        imagePullPolicy: Always
        ports:
        - containerPort: 9090
          name: metrics
        envFrom:
        - secretRef:
            name: app-config
        env:
        - name: TZ
          value: "America/Guatemala"
        resources:
          requests:
            cpu: 100m
            memory: 128Mi
          limits:
            cpu: 300m
            memory: 256Mi

```


**`fase2/dev/deployments/ms-inventory.yaml`**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ms-inventory
  namespace: pharmapp-dev
  labels:
    app: ms-inventory
spec:
  replicas: 1
  selector:
    matchLabels:
      app: ms-inventory
  template:
    metadata:
      labels:
        app: ms-inventory
    spec:
      containers:
      - name: ms-inventory
        image: us-central1-docker.pkg.dev/sa-g8-490906/pharm-g8/ms-inventory:latest
        imagePullPolicy: Always
        ports:
        - containerPort: 9090
          name: metrics
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: app-config
              key: DATABASE_URL_INVENTORY
        - name: TZ
          value: "America/Guatemala"
        envFrom:
        - secretRef:
            name: app-config
        resources:
          requests:
            cpu: 100m
            memory: 128Mi
          limits:
            cpu: 300m
            memory: 256Mi

```
**`fase2/dev/deployments/ms-quality.yaml`**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ms-quality
  namespace: pharmapp-dev
  labels:
    app: ms-quality
spec:
  replicas: 1
  selector:
    matchLabels:
      app: ms-quality
  template:
    metadata:
      labels:
        app: ms-quality
    spec:
      containers:
      - name: ms-quality
        image: us-central1-docker.pkg.dev/sa-g8-490906/pharm-g8/ms-quality:latest
        imagePullPolicy: Always
        ports:
        - containerPort: 9090
          name: metrics
        env:
        - name: DATABASE_URL_QUALITY
          valueFrom:
            secretKeyRef:
              name: app-config
              key: DATABASE_URL_QUALITY
        - name: TZ
          value: "America/Guatemala"
        envFrom:
        - secretRef:
            name: app-config
        resources:
          requests:
            cpu: 100m
            memory: 128Mi
          limits:
            cpu: 300m
            memory: 256Mi

```

---

### Services de métricas nuevos

Se crearon services independientes para cada microservicio apuntando exclusivamente al puerto 9090. Prometheus usa estos services para descubrir y scrapear las métricas dentro del clúster sin necesidad de pasar por el api-gateway.

Aspectos importantes:
- Son services de tipo ClusterIP, no necesitan IP pública
- Están en el namespace `pharmapp-dev`, no en `observability`
- Prometheus los accede desde `observability` usando el DNS interno del clúster: `ms-users-metrics.pharmapp-dev.svc.cluster.local:9090`

**`fase2/dev/services/ms-users-metrics.yaml`**

```yaml
apiVersion: v1
kind: Service
metadata:
  name: ms-users-metrics
  namespace: pharmapp-dev
  labels:
    app: ms-users
spec:
  selector:
    app: ms-users
  ports:
  - name: metrics
    port: 9090
    targetPort: 9090
```

**`fase2/dev/services/ms-inventory-metrics.yaml`**

```yaml
apiVersion: v1
kind: Service
metadata:
  name: ms-inventory-metrics
  namespace: pharmapp-dev
  labels:
    app: ms-inventory
spec:
  selector:
    app: ms-inventory
  ports:
  - name: metrics
    port: 9090
    targetPort: 9090

```


**`fase2/dev/services/ms-quality-metrics.yaml`**

```yaml
apiVersion: v1
kind: Service
metadata:
  name: ms-quality-metrics
  namespace: pharmapp-dev
  labels:
    app: ms-quality
spec:
  selector:
    app: ms-quality
  ports:
  - name: metrics
    port: 9090
    targetPort: 9090
```