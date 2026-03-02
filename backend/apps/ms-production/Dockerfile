# Dockerfile - ms-production
#
# Este Dockerfile esta pensado para un monorepo de NestJS.
# Se ubica en apps/ms-production/Dockerfile pero el build
# context debe ser la RAIZ del monorepo (backend/) porque
# necesita acceso al package.json y nest-cli.json raiz.
#
# Como construirlo:
#   docker build -f apps/ms-production/Dockerfile -t ms-production .
#   (el punto al final indica que el context es el directorio actual)

# ── STAGE 1: Build ────────────────────────────────────────────────────────────
# Usamos node:20-alpine porque es liviano y suficiente para compilar TypeScript
FROM node:20-alpine AS builder

WORKDIR /app

# Copiar primero solo los archivos de dependencias
# Docker cachea esta capa: si no cambian package.json ni nest-cli.json,
# no reinstala todo en cada build
COPY package*.json ./
COPY nest-cli.json ./
COPY tsconfig*.json ./

# Instalar TODAS las dependencias (dev incluidas, las necesita para compilar)
RUN npm install

# Copiar el codigo fuente de este microservicio
COPY apps/ms-production ./apps/ms-production

# Si tienes libs compartidas en el monorepo, descomenta esta linea:
# COPY libs ./libs

# Compilar TypeScript a JavaScript
# El flag --project le dice a NestJS cual app compilar dentro del monorepo
RUN npm run build ms-production

# ── STAGE 2: Produccion ───────────────────────────────────────────────────────
# Imagen final limpia, sin las devDependencies ni el codigo TypeScript
FROM node:20-alpine AS production

WORKDIR /app

# Solo copiar lo necesario para ejecutar
COPY package*.json ./

# Instalar solo dependencias de produccion (imagen mas liviana)
RUN npm install --only=production

# Copiar el codigo compilado desde el stage anterior
# En un monorepo, el output va a dist/apps/ms-production/
COPY --from=builder /app/dist ./dist

# Variables de entorno con valores por defecto
# Estas se sobreescriben en docker-compose o en los manifiestos de Kubernetes
ENV NODE_ENV=production
ENV NATS_URL=nats://nats:4222

# El microservicio no expone un puerto HTTP porque usa NATS,
# pero se puede agregar un endpoint de health check en el futuro
EXPOSE 3001

# Comando para iniciar el microservicio compilado
CMD ["node", "dist/apps/ms-production/main"]
