FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY nest-cli.json ./
COPY tsconfig*.json ./

RUN npm install

COPY apps/ms-notifications ./apps/ms-notifications

RUN npm run build ms-notifications

FROM node:20-alpine AS production

WORKDIR /app

COPY package*.json ./

RUN npm install --omit=dev

COPY --from=builder /app/dist ./dist

ENV NODE_ENV=production
ENV NATS_SERVERS=nats://nats:4222

CMD ["node", "dist/apps/ms-notifications/main"]
