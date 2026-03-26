# PHARM USAC - Guía Técnica de CI/CD y Despliegue

## Requisitos previos

- Google Cloud SDK instalado
- kubectl instalado
- Acceso al proyecto GCP `sa-g8-490906`
- Acceso al repositorio GitHub

---

## Arquitectura de pipelines

El proyecto cuenta con dos pipelines independientes:

- `pipeline.yml` — Backend (microservicios NestJS)
- `frontend.yml` — Frontend (React + Vite)

Ambos corren en paralelo y de forma independiente.

---

## Flujo de CI/CD por rama

### feature/**
```
build → unit-tests → integration-tests
```

### develop
```
build → unit-tests → integration-tests → qodana → docker → deploy-dev
```

### release/**
```
build → unit-tests → integration-tests → release (tag + GitHub Release) → docker-release (imágenes versionadas)
```

### main
```
build → unit-tests → integration-tests → deploy-prod (rolling update)
```

---

## Secrets requeridos en GitHub

| Secret | Descripción |
|--------|-------------|
| `GCP_SA_KEY` | JSON de la Service Account de GCP |
| `GCP_PROJECT_ID` | ID del proyecto GCP |
| `GCP_REGION` | Región de GCP (ej: `us-central1`) |
| `QODANA_TOKEN` | Token del proyecto en Qodana Cloud |

---

## Google Artifact Registry

Las imágenes Docker se almacenan en Google Artifact Registry (privado).

**Formato de imagen:**
```
us-central1-docker.pkg.dev/sa-g8-490906/pharm-g8/[microservicio]:[tag]
```

**Tags generados:**

| Evento | Tag |
|--------|-----|
| Push a develop | `latest` + hash del commit |
| Push a release/** | `v1.0.0` (versión del release) |

---

## Análisis de calidad - Qodana

- Corre en develop y Pull Requests hacia develop
- Analiza los microservicios: `ms-users`, `ms-inventory`, `ms-production`
- Usa baseline (`qodana.sarif.json`) para ignorar problemas preexistentes
- Reporte disponible en Qodana Cloud y como artefacto en GitHub Actions

---

## Pruebas

| Tipo | Comando | Cuándo corre |
|------|---------|-------------|
| Unitarias | `npm test` | feature, develop, release, main |
| Integración (mocks) | `npm run test:integration` | feature, develop, release, main |
| Integración (BD) | `npm run test:integration:db` | feature, develop, release, main |

Las pruebas de integración con BD usan `pg-mem` (PostgreSQL en memoria), no requieren BD externa.

---

## Despliegue en GKE

### Entornos

| Entorno | Namespace | Se actualiza desde |
|---------|-----------|-------------------|
| Desarrollo | `pharmapp-dev` | develop |
| Producción | `pharmapp-prod` | main |

### Crear el cluster

```
GCP Console → Kubernetes Engine → Crear clúster estándar
- Nombre: pharm-g8-cluster
- Tipo: Zonal
- Zona: us-central1-a
- Tipo de máquina: e2-small
- Spot VMs: activado
- Nodos: 3
```

### Primer despliegue (manual)

**Paso 1 - Inicializar infraestructura:**
```powershell
.\deploy-gke-init.ps1
```

Esto crea namespaces, configmaps y services. Al terminar muestra las IPs de los LoadBalancers.

**Paso 2 - Obtener IPs:**
```powershell
kubectl get services -n pharmapp-dev
kubectl get services -n pharmapp-prod
```

**Paso 3 - Crear archivos de variables:**

Crear `backend/.env.dev` con las IPs de dev:
```dotenv
CORS_ORIGIN=http://[IP-FRONTEND-DEV]
FRONTEND_URL=http://[IP-FRONTEND-DEV]
NATS_SERVERS=nats://nats.pharmapp-dev.svc.cluster.local:4222
NATS_URL=nats://nats.pharmapp-dev.svc.cluster.local:4222
# resto de variables del .env
```

Crear `backend/.env.prod` con las IPs de prod:
```dotenv
CORS_ORIGIN=http://[IP-FRONTEND-PROD]
FRONTEND_URL=http://[IP-FRONTEND-PROD]
NATS_SERVERS=nats://nats.pharmapp-prod.svc.cluster.local:4222
NATS_URL=nats://nats.pharmapp-prod.svc.cluster.local:4222
# resto de variables del .env
```

**Paso 4 - Desplegar:**
```powershell
.\deploy-gke-deploy.ps1
```

### Actualizaciones (automático)

Después del primer despliegue, el pipeline actualiza automáticamente:

- Push a develop → rolling update en `pharmapp-dev`
- Merge a main → rolling update en `pharmapp-prod` con la versión del último release

### Eliminar el cluster

```powershell
gcloud container clusters delete pharm-g8-cluster --zone us-central1-a --project sa-g8-490906
```

---

## Crear un release

```bash
git checkout develop
git pull origin develop
git checkout -b release/X.X.X
git push origin release/X.X.X
```

El pipeline genera automáticamente:
- Tag `vX.X.X` en GitHub
- Release formal en GitHub
- Imágenes Docker versionadas en GAR
