FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY nest-cli.json ./
COPY tsconfig*.json ./
COPY tsconfig.build.json ./

RUN npm install

COPY apps ./apps

RUN npx nest build ms-payments

FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install --omit=dev

COPY --from=builder /app/dist ./dist

EXPOSE 3004

ENV NODE_ENV=production
ENV NATS_SERVERS=nats://nats:4222

CMD ["node", "dist/apps/ms-payments/main.js"]
