/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import * as winston from 'winston';

// Formato legible para archivo local; en Kubernetes el consumo principal va por stdout JSON.
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
const fileFormat = winston.format.combine(
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
  winston.format.timestamp(),
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
  winston.format.printf(({ timestamp, level, message, service, traceId }) => {
    const currentService = String(service ?? 'ms-inventory');
    const currentTraceId = String(traceId ?? 'null');
    const normalizedMessage =
      typeof message === 'string' ? message : JSON.stringify(message);

    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    return `${timestamp} [${level.toUpperCase()}] [${currentService}] [traceId=${currentTraceId}] ${normalizedMessage}`;
  }),
);

export const winstonConfig: winston.LoggerOptions = {
  // En prod se recomienda info; en desarrollo puede subirse a debug con LOG_LEVEL.
  level: process.env.LOG_LEVEL || 'info',
  defaultMeta: {
    // service y traceId quedan siempre presentes para facilitar filtros en Kibana.
    service: 'ms-inventory',
    traceId: null,
  },
  transports: [
    // Salida critica para Fluent Bit: JSON puro por stdout.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    new winston.transports.Console({
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      format: winston.format.combine(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-call
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
    }),
    // Archivo local opcional para desarrollo.
    new winston.transports.File({
      filename: 'logs/app.log',
      format: fileFormat,
    }),
  ],
};
