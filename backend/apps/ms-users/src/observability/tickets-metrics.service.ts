import { Injectable } from '@nestjs/common';

type LabeledHistogramObserver = {
  observe: (value: number) => void;
};

type LabeledGaugeObserver = {
  set: (value: number) => void;
  inc: (value?: number) => void;
  dec: (value?: number) => void;
};

type HistogramMetric = {
  labels: (...labels: string[]) => LabeledHistogramObserver;
};

type GaugeMetric = {
  labels: (...labels: string[]) => LabeledGaugeObserver;
};

type PromClientLike = {
  Histogram: new (config: {
    name: string;
    help: string;
    labelNames: string[];
    buckets?: number[];
  }) => HistogramMetric;
  Gauge: new (config: {
    name: string;
    help: string;
    labelNames: string[];
  }) => GaugeMetric;
  register: {
    getSingleMetric: (name: string) => unknown;
  };
};

const promClient = require('prom-client') as PromClientLike;

/**
 * Servicio de métricas de rendimiento para tickets.
 * Rastrea latencia de operaciones y concurrencia activa.
 * Optimizado para monitoreo de performance del módulo de tickets.
 */
@Injectable()
export class TicketsMetricsService {
  private readonly operationDurationSeconds: HistogramMetric;
  private readonly concurrentOperationsActive: GaugeMetric;

  constructor() {
    // Latencia de operaciones de tickets [operation]
    const existingOperationMetric = promClient.register.getSingleMetric(
      'tickets_operation_duration_seconds',
    );
    if (existingOperationMetric) {
      this.operationDurationSeconds = existingOperationMetric as HistogramMetric;
    } else {
      this.operationDurationSeconds = new promClient.Histogram({
        name: 'tickets_operation_duration_seconds',
        help: 'Latency of ticket operations (create, list, assign, close, addComment)',
        labelNames: ['operation'],
        buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5], // 10ms to 5s
      });
    }

    // Operaciones concurrentes activas [operation]
    const existingConcurrentMetric = promClient.register.getSingleMetric(
      'tickets_concurrent_operations_active',
    );
    if (existingConcurrentMetric) {
      this.concurrentOperationsActive =
        existingConcurrentMetric as GaugeMetric;
    } else {
      this.concurrentOperationsActive = new promClient.Gauge({
        name: 'tickets_concurrent_operations_active',
        help: 'Current number of concurrent active ticket operations',
        labelNames: ['operation'],
      });
    }
  }

  /**
   * Registra el inicio de una operación de tickets.
   * Incrementa contador de operaciones concurrentes.
   * @param operationType - Tipo de operación (create, list, assign, close, getOne, addComment, changeStatus)
   * @returns Función para finalizar la operación y registrar duración
   */
  startOperation(operationType: string): () => void {
    const normalizedOperation = operationType || 'unknown';
    const startedAt = process.hrtime.bigint();

    // Incrementa operaciones concurrentes
    this.concurrentOperationsActive.labels(normalizedOperation).inc();

    // Retorna función para finalizar
    return () => {
      try {
        const elapsedNanoseconds = process.hrtime.bigint() - startedAt;
        const durationSeconds = Number(elapsedNanoseconds) / 1_000_000_000;
        this.operationDurationSeconds
          .labels(normalizedOperation)
          .observe(durationSeconds);
      } finally {
        // Decrementa operaciones concurrentes (siempre)
        this.concurrentOperationsActive.labels(normalizedOperation).dec();
      }
    };
  }
}
