# Diagrama de Alto Nivel

El sistema centraliza los procesos de negocio en seis módulos funcionales (autenticación, planificación, producción, calidad, inventario y notificaciones) desplegados en el namespace pharmapp-dev dentro de un clúster GKE en Google Cloud. Los microservicios se comunican entre sí mediante NATS como bus de mensajería y persisten información en bases de datos PostgreSQL alojadas en NEON. El acceso externo se gestiona a través de un Load Balancer que enruta las peticiones hacia el API Gateway.

Desde el punto de vista de observabilidad, el sistema cuenta con un namespace independiente observability que centraliza el monitoreo y la gestión de logs. Prometheus recolecta métricas de los microservicios y del clúster apoyado por kube-state-metrics, mientras Grafana las visualiza en dashboards en tiempo real. Para la gestión de logs, Fluent Bit captura automáticamente los logs estructurados generados por los microservicios, los envía a Elasticsearch para su indexación y almacenamiento, y Kibana permite su visualización y análisis. 

![Diagrama de alto nivel](imgs/DiagramaAltoNivel.svg)
