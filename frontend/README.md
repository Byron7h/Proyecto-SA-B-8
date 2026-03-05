# Frontend PHARM – USAC.SA (React + Vite)

## Variables de entorno

Crear un archivo `.env` (o usar `.env.production` en Docker) con:

```env
VITE_API_URL=http://localhost:3000
VITE_API_TIMEOUT=15000
VITE_AUTH_STORAGE_KEY=pharm_usac_sa_access_token
```

- `VITE_API_URL`: URL base del API Gateway.
- `VITE_API_TIMEOUT`: timeout global de Axios en ms.
- `VITE_AUTH_STORAGE_KEY`: clave para persistir el JWT en `localStorage`.

## Flujo de autenticación

- Login en `POST /auth/login`.
- Validación de sesión con `GET /auth/verify` al refrescar.
- Actualmente solo `/login` usa `PublicRoute`; las demás rutas permanecen públicas.

## Scripts

- `npm run dev`
- `npm run build`
- `npm run preview`
