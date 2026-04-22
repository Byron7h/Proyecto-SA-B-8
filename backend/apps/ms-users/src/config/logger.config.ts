import * as winston from 'winston';

// Formato legible para archivo local (diagnostico rapido en desarrollo).
const fileFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.printf(({ timestamp, level, message, service, traceId }) => {
    const currentService = String(service ?? 'ms-users');
    const currentTraceId = String(traceId ?? 'null');
    const normalizedMessage =
      typeof message === 'string' ? message : JSON.stringify(message);

    return `${timestamp} [${level.toUpperCase()}] [${currentService}] [traceId=${currentTraceId}] ${normalizedMessage}`;
  }),
);

export const winstonConfig: winston.LoggerOptions = {
  // LOG_LEVEL permite subir a debug en local sin tocar codigo.
  level: process.env.LOG_LEVEL || 'info',
  defaultMeta: {
    // Campos base presentes en todos los logs para filtro en Kibana.
    service: 'ms-users',
    traceId: null,
  },
  transports: [
    // Flujo principal para Kubernetes: JSON puro por stdout.
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
    }),
    // Copia local opcional para desarrollo.
    new winston.transports.File({
      filename: 'logs/app.log',
      format: fileFormat,
    }),
  ],
};
