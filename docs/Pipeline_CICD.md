# Pipeline CI/CD — PHARM USAC.SA Fase II

## Descripción General

El pipeline de Integración Continua (CI) y Despliegue Continuo (CD) implementado en PHARM-USAC.SA utiliza **GitHub Actions** para automatizar validación, construcción y despliegue hacia **Google Kubernetes Engine (GKE)**. El sistema sigue **Git Flow** con ramas dedicadas para características, desarrollo, releases y producción mediante dos workflows: `pipeline.yml` (backend) y `frontend.yaml` (frontend).

**Tecnologías utilizadas:**
- **CI/CD:** GitHub Actions (workflows YAML)
- **Registro de imágenes:** Google Artifact Registry (GAR)
- **Orquestación:** Google Kubernetes Engine (GKE) - `pharm-g8-cluster` en `us-central1-a`
- **Análisis de código:** Qodana v2025.3 (SonarQube)
- **Container runtime:** Docker con target production

---

## Git Flow Strategy

El pipeline sigue una estrategia de Git Flow con 4 ramas principales:

```mermaid
flowchart LR
    A["feature/*<br/>Desarrollo"] -->|CI: Build + Test| B{"Tests<br/>pasaron?"}
    B -->|No| E["Stop<br/>Fix code"]
    B -->|Sí| C["Pull Request<br/>hacia develop"]
    C -->|Code Review| D["Merge to develop"]
    D -->|CD: Test + Qodana + Docker| F["Deploy DEV<br/>pharmapp-dev"]
    F -->|QA Validation| G["Create Release<br/>release/X.Y.Z"]
    G -->|CI: Build + Test| H{"Tests<br/>OK?"}
    H -->|No| I["Stop<br/>Fix code"]
    H -->|Sí| J["Docker Release<br/>vX.Y.Z → GAR"]
    J -->|Ready for PROD| K["Merge main"]
    K -->|CD: Deploy| L["Deploy PROD<br/>pharmapp-prod<br/>Rolling Update"]
    L --> M["Production"]
    
    style A fill:#1565c0,stroke:#0d47a1,stroke-width:2px,color:#fff
    style G fill:#6a1b9a,stroke:#4a148c,stroke-width:2px,color:#fff
    style K fill:#6a1b9a,stroke:#4a148c,stroke-width:2px,color:#fff
    style M fill:#2e7d32,stroke:#1b5e20,stroke-width:2px,color:#fff
    style E fill:#c62828,stroke:#b71c1c,stroke-width:2px,color:#fff
    style I fill:#c62828,stroke:#b71c1c,stroke-width:2px,color:#fff
    style B fill:#1565c0,stroke:#0d47a1,stroke-width:2px,color:#fff
    style H fill:#1565c0,stroke:#0d47a1,stroke-width:2px,color:#fff
```

| Rama | Propósito | CI Jobs | CD Jobs | Cuándo |
|------|-----------|---------|---------|--------|
| feature/** | Desarrollo de funcionalidades | Build, Unit Tests, Integration Tests | Ninguno | Siempre |
| develop | Rama de integración y testing | Build, Unit Tests, Integration Tests, Qodana | Docker (latest + SHA), Deploy DEV | Después de pasar todos los tests |
| release/** | Preparación de release | Build, Unit Tests, Integration Tests | Docker versionado (vX.Y.Z), Release tag en GitHub | Manual / PR hacia main |
| main | Producción | Build, Unit Tests, Integration Tests | Deploy PROD con versión | workflow_dispatch o merge desde release |

---

## Flujo por Rama Detallado

### Rama 1: feature/** (Desarrollo)

**Triggers:**
- Push a `feature/**`
- Pull Request hacia `develop` o `main`
- `workflow_dispatch` manual

**Pipeline que se ejecuta:**

```mermaid
flowchart LR
    A["Build<br/>npm build"] --> B["Unit Tests<br/>npm test"]
    B --> C["Integration Tests<br/>npm test:integration"]
    C --> D{"Todos<br/>pasaron?"}
    D -->|No| E["Pipeline STOP"]
    D -->|Sí| F["Feature Ready"]
    
    style A fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style B fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style C fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style D fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style F fill:#2e7d32,stroke:#1b5e20,stroke-width:2px,color:#fff
    style E fill:#c62828,stroke:#b71c1c,stroke-width:2px,color:#fff
```

**Detalles:**
- Compila todos los microservicios (matriz paralela × 7 servicios)
- Ejecuta tests unitarios: `npm test`
- Ejecuta tests de integración: `npm run test:integration` + `npm run test:integration:db`
- **No genera imágenes Docker**
- **No despliega a ningún ambiente**
- Si hay errores, el pipeline se detiene

---

### Rama 2: develop (Integración - DEV)

**Triggers:**
- Push a `develop` (después de merge de feature)
- Pull Request hacia `main` (bloquea si falla CI)

**Pipeline que se ejecuta:**

```mermaid
flowchart LR
    A["Build<br/>npm build"] --> B["Unit Tests<br/>npm test"]
    B --> C["Integration Tests<br/>test:integration<br/>test:integration:db"]
    C --> D["Qodana<br/>Static Analysis"]
    D --> E{"Errores<br/>críticos?"}
    E -->|Sí| F["Pipeline STOP"]
    E -->|No| G["Build Docker<br/>:latest + :SHA"]
    G --> H["Push GAR<br/>pharm-g8"]
    H --> I["Deploy DEV<br/>rollout restart<br/>pharmapp-dev"]
    I --> J{"Rollout<br/>OK?"}
    J -->|No| K["Rollback"]
    J -->|Sí| L["DEV Ready<br/>~30 min"]
    
    style A fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style B fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style C fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style D fill:#558b2f,stroke:#33691e,stroke-width:2px,color:#fff
    style G fill:#e65100,stroke:#bf360c,stroke-width:2px,color:#fff
    style H fill:#e65100,stroke:#bf360c,stroke-width:2px,color:#fff
    style I fill:#ad1457,stroke:#880e4f,stroke-width:2px,color:#fff
    style L fill:#2e7d32,stroke:#1b5e20,stroke-width:2px,color:#fff
    style F fill:#c62828,stroke:#b71c1c,stroke-width:2px,color:#fff
    style K fill:#c62828,stroke:#b71c1c,stroke-width:2px,color:#fff
    style E fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style J fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
```

**Jobs:**

| Job | Cuándo | Acción | Frecuencia |
|-----|--------|--------|-----------|
| `build` | Siempre | Compila backend (matriz 7 microservicios) | ~2 min |
| `unit-tests` | Si build ✓ | `npm test` en backend | ~5 min |
| `integration-tests` | Si unit-tests ✓ | Test con BD mock y real | ~10 min |
| `qodana` | Si develop/PR | Análisis estático Qodana | ~3 min |
| `docker` | Si develop + qodana ✓ | Build + push a GAR (latest + SHA) | ~8 min |
| `deploy-dev` | Si docker ✓ | `kubectl rollout restart` en pharmapp-dev | ~2 min |

**Imágenes generadas:**
```
us-central1-docker.pkg.dev/[GCP_PROJECT_ID]/pharm-g8/api-gateway:latest
us-central1-docker.pkg.dev/[GCP_PROJECT_ID]/pharm-g8/api-gateway:abc123def456789

us-central1-docker.pkg.dev/[GCP_PROJECT_ID]/pharm-g8/ms-inventory:latest
us-central1-docker.pkg.dev/[GCP_PROJECT_ID]/pharm-g8/ms-inventory:abc123def456789
```

**Ambiente DEV - Despliegue:**
```yaml
Namespace: pharmapp-dev
Estrategia: kubectl rollout restart (tira pods, Kubernetes pull latest image)
Timeout: 120 segundos

Microservicios desplegados (7):
  - api-gateway
  - ms-users
  - ms-inventory
  - ms-notifications
  - ms-planning
  - ms-production
  - ms-quality

Frontend: (opcional, si cambios en ./frontend)
  - frontend
```

**Resultado:** Cambios disponibles en DEV en ~30 minutos desde el push

---

### Rama 3: release/** (Preparación de Release)

**Triggers:**
- Push a `release/X.Y.Z` (creada manualmente desde develop)

**Pipeline que se ejecuta:**

```mermaid
flowchart LR
    A["Build<br/>npm build"] --> B["Unit Tests<br/>npm test"]
    B --> C["Integration Tests<br/>test:integration"]
    C --> D["Release Job<br/>Create tag vX.Y.Z<br/>Create GitHub Release"]
    D --> E["Docker Release<br/>Build :vX.Y.Z"]
    E --> F["Push GAR<br/>pharm-g8/:vX.Y.Z"]
    F --> G["Images Ready<br/>for PROD"]
    
    style A fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style B fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style C fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style D fill:#558b2f,stroke:#33691e,stroke-width:2px,color:#fff
    style E fill:#e65100,stroke:#bf360c,stroke-width:2px,color:#fff
    style F fill:#e65100,stroke:#bf360c,stroke-width:2px,color:#fff
    style G fill:#2e7d32,stroke:#1b5e20,stroke-width:2px,color:#fff
```

**Jobs:**

| Job | Acción |
|-----|--------|
| `build`, `unit-tests`, `integration-tests` | Igual que develop |
| `release` | Crea tag de GitHub + GitHub Release |
| `docker-release` | Construye imágenes con tag de versión (v1.2.3) |

**Proceso de Release:**

1. Desarrollador crea rama: `git checkout -b release/1.2.3 develop`
2. Push a GitHub: `git push origin release/1.2.3`
3. GitHub Actions automáticamente:
   - Extrae versión: `1.2.3`
   - Crea tag: `v1.2.3`
   - Crea GitHub Release con ese tag
   - Construye imágenes con tag `v1.2.3`
   - Pushea a GAR

**Imágenes generadas:**
```
us-central1-docker.pkg.dev/[PROJECT_ID]/pharm-g8/api-gateway:v1.2.3
us-central1-docker.pkg.dev/[PROJECT_ID]/pharm-g8/ms-inventory:v1.2.3
us-central1-docker.pkg.dev/[PROJECT_ID]/pharm-g8/ms-users:v1.2.3
... (7 microservicios + frontend)
```

**No despliega automáticamente** - imágenes quedan en GAR esperando deploy manual a PROD

---

### Rama 4: main (Producción)

**Triggers:**
- Push a `main` (desde merge de release)
- `workflow_dispatch` manual (emergencia)

**Pipeline que se ejecuta:**

```mermaid
flowchart LR
    A["Build<br/>npm build"] --> B["Unit Tests<br/>npm test"]
    B --> C["Integration Tests<br/>test:integration"]
    C --> D["Get Version<br/>git describe --tags<br/>latest: vX.Y.Z"]
    D --> E["Deploy PROD<br/>kubectl set image<br/>:vX.Y.Z"]
    E --> F{"Rolling<br/>Update OK?"}
    F -->|No| G["Rollback<br/>kubectl rollout undo"]
    F -->|Sí| H["PROD Ready<br/>~15 min<br/>Zero downtime"]
    
    style A fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style B fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style C fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
    style D fill:#558b2f,stroke:#33691e,stroke-width:2px,color:#fff
    style E fill:#ad1457,stroke:#880e4f,stroke-width:2px,color:#fff
    style H fill:#2e7d32,stroke:#1b5e20,stroke-width:2px,color:#fff
    style G fill:#c62828,stroke:#b71c1c,stroke-width:2px,color:#fff
    style F fill:#0277bd,stroke:#01579b,stroke-width:2px,color:#fff
```

**Jobs:**

| Job | Acción |
|-----|--------|
| `build`, `unit-tests`, `integration-tests` | Igual que develop |
| `deploy-prod` | Obtiene último tag + depliega a pharmapp-prod |

**Despliegue PROD:**

```bash
# Obtiene versión más reciente
VERSION=$(git describe --tags --abbrev=0)  # v1.2.3

# Despliega esa versión en PROD
kubectl set image deployment/api-gateway \
  api-gateway=us-central1-docker.pkg.dev/[PROJECT]/pharm-g8/api-gateway:v1.2.3 \
  -n pharmapp-prod

# Para cada microservicio (en paralelo)
```

**Ambiente PROD:**
```yaml
Namespace: pharmapp-prod
Estrategia: kubectl set image (rolling update, sin downtime)
Timeout: 120 segundos por microservicio

Deployments: api-gateway, ms-users, ms-inventory, ms-notifications, ms-planning, ms-production, ms-quality, frontend
```

**Resultado:** Nueva versión en PROD en ~10-15 minutos

---

## Arquitectura de Infraestructura

```mermaid
graph TB
    subgraph GitHub["🐙 GitHub"]
        Repo["Repository<br/>pipeline.yml<br/>frontend.yaml"]
        Secrets["GitHub Secrets<br/>GCP_SA_KEY<br/>GCP_PROJECT_ID<br/>GCP_REGION<br/>QODANA_TOKEN"]
    end
    
    subgraph GHA["⚙️ GitHub Actions"]
        Build["Build Job<br/>npm install<br/>npm run build"]
        Test["Test Jobs<br/>unit-tests<br/>integration-tests"]
        Qodana["🔍 Qodana<br/>Static Analysis<br/>SonarQube"]
        Docker["🐳 Docker Build<br/>target: production<br/>multi-tag"]
    end
    
    subgraph GCP["☁️ Google Cloud"]
        GAR["Google Artifact<br/>Registry<br/>pharm-g8/"]
        GKE["Google Kubernetes<br/>Engine<br/>pharm-g8-cluster"]
    end
    
    subgraph K8s["Kubernetes"]
        subgraph DEV["Namespace: pharmapp-dev"]
            DevPods["Pods (latest images)<br/>api-gateway<br/>ms-services<br/>frontend"]
        end
        subgraph PROD["Namespace: pharmapp-prod"]
            ProdPods["Pods (vX.Y.Z images)<br/>api-gateway<br/>ms-services<br/>frontend"]
        end
    end
    
    GitHub -->|Trigger| GHA
    GHA -->|Auth + Config| Secrets
    GHA -->|Build + Test| Build
    Build -->|If pass| Test
    Test -->|If pass| Qodana
    Qodana -->|If OK| Docker
    Docker -->|Push| GAR
    GAR -->|Deploy| GKE
    GKE -->|DEV env| K8s
    K8s -->|Users access| DEV
    K8s -->|Users access| PROD
```

---

## Flujo Completo: Feature a Producción

```mermaid
sequenceDiagram
    participant Dev as 👨‍💻 Dev
    participant GH as 🐙 GitHub
    participant GHA as ⚙️ Actions  
    participant QA as 🔍 Qodana
    participant GAR as 🐳 GAR
    participant GKE as ☸️ K8s

    Dev->>GH: 1. git push feature/xyz
    GH->>GHA: Trigger: Build + Unit Tests + Integration
    GHA-->>Dev: ✅ Feature tests pass
    
    Dev->>GH: 2. Create Pull Request feature/xyz → develop
    GH->>GHA: Trigger: Re-run tests + Qodana
    GHA->>QA: Scan code
    QA-->>GHA: No críticos
    GHA-->>GH: ✅ All checks pass
    
    Note over Dev,GH: Code Review + Aproval
    
    Dev->>GH: 3. Merge PR
    GH->>GHA: Trigger: build + test + qodana + docker + deploy-dev
    GHA->>GAR: Build + Push latest + commit-sha
    GAR-->>GHA: ✅ Images pushed
    GHA->>GKE: kubectl rollout restart (pharmapp-dev)
    GKE-->>GHA: ✅ DEV rolling update ok
    GHA-->>Dev: ✅ Available in DEV
    
    Dev->>GH: 4. git push release/1.2.3
    GH->>GHA: Trigger: tests + release + docker-release
    GHA->>GH: Create tag v1.2.3 + GitHub Release
    GHA->>GAR: Build + Push versionado v1.2.3
    GAR-->>GHA: ✅ Release images ready
    GHA-->>Dev: ✅ Ready for PROD
    
    Dev->>GH: 5. Merge release → main
    GH->>GHA: Trigger: deploy-prod
    GHA->>GKE: kubectl set image v1.2.3 (pharmapp-prod)
    GKE-->>GHA: Rolling update OK
    GHA-->>Dev: ✅ PROD deployed
```

---

## Secretos de GitHub Requeridos

Configurar en: **Settings → Secrets and variables → Actions**

| Secret | Ejemplo | Usado en |
|--------|---------|----------|
| `GCP_SA_KEY` | `{"type": "service_account", ...}` | Docker jobs, Deploy jobs |
| `GCP_PROJECT_ID` | `pharm-usac-2026` | Docker build command |
| `GCP_REGION` | `us-central1` | GAR docker.pkg.dev URL |
| `QODANA_TOKEN` | `abcd1234...` (desde Qodana) | Qodana scan job |

**Cómo obtenerlos:**

1. **GCP_SA_KEY**: Crear Service Account en Google Cloud → Descargar JSON
2. **GCP_REGION** + **GCP_PROJECT_ID**: Dados por el administrador de GCP
3. **QODANA_TOKEN**: Registrarse en Qodana Cloud → Token

---

## Versionamiento de Imágenes Docker

### En develop

```
├─ latest: Última imagen de develop
├─ abc123def456789 (commit SHA): Imagen específica de un commit
└─ Ambos tags apuntan al mismo image digest
```

**Uso:** DEV siempre tira imágenes `latest` mediante `pullPolicy: Always`

### En release/**

```
├─ v1.2.3 (semver): Versión formal
└─ Tag creado automáticamente en GitHub
```

**Uso:** PROD despliega versión específica, muy importante para rollback

---

## Qodana - Análisis Estático

**¿Qué es?** SonarQube cloud - análisis automático de código para detectar bugs y vulnerabilidades

**Cuándo corre:**
- En ramas `develop` automáticamente después de tests
- En Pull Requests hacia `develop` o `main`
- **NO** en feature branches

**Condiciones de bloqueo:**

| Severidad | Acción |
|-----------|--------|
| 🔴 CRÍTICO (Critical) | ❌ Rechaza MR / Bloquea deploy |
| 🟠 ALTO (High) | ⚠️ Warning (puede continuar) |
| 🟡 MEDIO (Medium) | ⚠️ Warning (puede continuar) |
| 🔵 BAJO (Low) | ℹ️ Info (ignorado) |

**Baseline:** El archivo `qodana.sarif.json` en el repo define qué issues se ignoran

---

## Troubleshooting

| Problema | Causa | Solución |
|----------|-------|----------|
| "Build failed" | TypeScript syntax | Revisar errores compilación, fix y repush |
| "Tests failed" | Test assertion error | Revisar logs test, corregir código, push |
| "Qodana critical detected" | Vulnerabilidad o bug | Revisar reporte Qodana, fix, push |
## Referencias

- **Backend Workflow:** [.github/workflows/pipeline.yml](.github/workflows/pipeline.yml)
- **Frontend Workflow:** [.github/workflows/frontend.yaml](.github/workflows/frontend.yaml)
- **Qodana Baseline:** [qodana.sarif.json](../qodana.sarif.json)
- **Kubernetes DEV:** [k8s/fase2/dev/](../k8s/fase2/dev/)
- **Kubernetes PROD:** [k8s/fase2/prod/](../k8s/fase2/prod/)
- **Docker configs:** Backend: `./backend/apps/[ms]/Dockerfile`, Frontend: `./frontend/Dockerfile`

