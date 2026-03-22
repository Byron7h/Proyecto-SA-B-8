# Kubernetes - PHARM USAC

Manifiestos Kubernetes para despliegue local de componentes principales del sistema.

## Estructura

- `namespace.yaml`
- `deployments/`
- `services/`
- `configmaps/`
- `hpa/`
- `deploy-local.ps1`

## Requisitos

- Cluster Kubernetes local (Docker Desktop, Minikube o Kind)
- `kubectl` configurado

## Instrucciones de ejecucion

### Opcion 1: script PowerShell

```powershell
cd k8s
./deploy-local.ps1
```

### Opcion 2: aplicar manualmente

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmaps/
kubectl apply -f k8s/deployments/
kubectl apply -f k8s/services/
kubectl apply -f k8s/hpa/
```

### Verificacion

```bash
kubectl get pods -n pharmapp
kubectl get svc -n pharmapp
```

## Diagrama de arquitectura (Mermaid)

```mermaid
flowchart LR
	U[Usuario]
	FE[Frontend - React/Vite]
	AGW[API Gateway]

	subgraph NATS_BUS[NATS]
		NATS[(Broker de Mensajeria)]
	end

	subgraph MS[Microservicios NestJS]
		INV[ms-inventory]
		PLA[ms-planning]
		PRO[ms-production]
		QUA[ms-quality]
		USR[ms-users]
		NOTI[ms-notifications]
	end

	subgraph DB[Persistencia]
		D1[(inventory DB)]
		D2[(planning DB)]
		D3[(production DB)]
	end

	U --> FE --> AGW

	AGW --> INV
	AGW --> PLA
	AGW --> PRO
	AGW --> QUA
	AGW --> USR
	AGW --> NOTI

	INV <-->|eventos| NATS
	PLA <-->|eventos| NATS
	PRO <-->|eventos| NATS
	QUA <-->|eventos| NATS
	USR <-->|eventos| NATS
	NOTI <-->|eventos| NATS

	INV --> D1
	PLA --> D2
	PRO --> D3
```
