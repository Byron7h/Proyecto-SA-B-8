# Dockerfile - ms-inventory
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY nest-cli.json ./
COPY tsconfig*.json ./

RUN npm install

COPY apps/ms-inventory ./apps/ms-inventory

RUN npm run build ms-inventory

FROM node:20-alpine AS production

WORKDIR /app

COPY package*.json ./

# Instalar solo dependencias de produccion (imagen mas liviana)
RUN npm install --only=production

COPY --from=builder /app/dist ./dist

# Variables de entorno con valores por defecto
# Estas se sobreescriben en docker-compose o en los manifiestos de Kubernetes
ENV NODE_ENV=production
ENV NATS_URL=nats://nats:4222

EXPOSE 3003

# Comando para iniciar el microservicio compilado
CMD ["node", "dist/apps/ms-inventory/main"]
