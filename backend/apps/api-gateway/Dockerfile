FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY nest-cli.json ./
COPY tsconfig*.json ./

RUN npm install

COPY apps/api-gateway ./apps/api-gateway

RUN npm run build api-gateway

FROM node:20-alpine AS production

WORKDIR /app

COPY package*.json ./

RUN npm install --omit=dev

COPY --from=builder /app/dist ./dist

ENV NODE_ENV=production
ENV NATS_SERVERS=nats://nats:4222
ENV API_GATEWAY_PORT=3000

EXPOSE 3000

CMD ["node", "dist/apps/api-gateway/main"]
