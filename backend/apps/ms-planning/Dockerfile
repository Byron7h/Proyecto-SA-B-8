# Dockerfile - ms-planning

FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY nest-cli.json ./
COPY tsconfig*.json ./

RUN npm install

COPY apps/ms-planning ./apps/ms-planning

RUN npm run build ms-planning

FROM node:20-alpine AS production

WORKDIR /app

# Solo copiar lo necesario para ejecutar
COPY package*.json ./

# Instalar solo dependencias de produccion (imagen mas liviana)
RUN npm install --only=production

COPY --from=builder /app/dist ./dist

ENV NODE_ENV=production
ENV NATS_URL=nats://nats:4222

EXPOSE 3002

# Comando para iniciar el microservicio compilado
CMD ["node", "dist/apps/ms-planning/main"]
