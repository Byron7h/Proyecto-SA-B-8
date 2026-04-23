import * as winston from 'winston';

// Formato legible para archivo local; el flujo principal en K8s va por stdout JSON.
const fileFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.printf(({ timestamp, level, message, service, traceId }) => {
    const currentService = String(service ?? 'ms-quality');
    const currentTraceId = String(traceId ?? 'null');
    const normalizedMessage =
      typeof message === 'string' ? message : JSON.stringify(message);

    return `${timestamp} [${level.toUpperCase()}] [${currentService}] [traceId=${currentTraceId}] ${normalizedMessage}`;
  }),
);

export const winstonConfig: winston.LoggerOptions = {
  // En produccion se recomienda info; en local puede usarse debug para stack traces.
  level: process.env.LOG_LEVEL || 'info',
  defaultMeta: {
    // Campos base para filtros consistentes en Kibana.
    service: 'ms-quality',
    traceId: null,
  },
  transports: [
    // Salida principal para Fluent Bit: JSON puro en consola/stdout.
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
    }),
    // Archivo local de apoyo (principalmente desarrollo).
    new winston.transports.File({
      filename: 'logs/app.log',
      format: fileFormat,
    }),
  ],
};
