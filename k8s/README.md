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
