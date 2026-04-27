import { Injectable } from '@nestjs/common';

type LabeledHistogramObserver = {
  observe: (value: number) => void;
};

type LabeledCounterObserver = {
  inc: () => void;
};

type HistogramMetric = {
  labels: (...labels: string[]) => LabeledHistogramObserver;
};

type CounterMetric = {
  labels: (...labels: string[]) => LabeledCounterObserver;
};

type GaugeMetric = {
  labels: (...labels: string[]) => {
    set: (value: number) => void;
    inc: (value?: number) => void;
    dec: (value?: number) => void;
  };
};

type PromClientLike = {
  Histogram: new (config: {
    name: string;
    help: string;
    labelNames: string[];
    buckets?: number[];
  }) => HistogramMetric;
  Counter: new (config: {
    name: string;
    help: string;
    labelNames: string[];
  }) => CounterMetric;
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
 * Servicio de métricas específicas para ecommerce en ms-inventory.
 * Rastrea cambios de stock y latencia de consultas de disponibilidad.
 * Optimizado para observabilidad de operaciones de carrito y checkout.
 */
@Injectable()
export class EcommerceMetricsService {
  private readonly stockUpdatesTotal: CounterMetric;
  private readonly availabilityCheckDurationSeconds: HistogramMetric;

  constructor() {
    // Stock updates totales [product_name, operation, result]
    const existingStockMetric =
      promClient.register.getSingleMetric('inventory_stock_updates_total');
    if (existingStockMetric) {
      this.stockUpdatesTotal = existingStockMetric as CounterMetric;
    } else {
      this.stockUpdatesTotal = new promClient.Counter({
        name: 'inventory_stock_updates_total',
        help: 'Total stock updates (sales, restocks, transfers)',
        labelNames: ['product_name', 'operation', 'result'],
      });
    }

    // Latencia de consultas de disponibilidad [product_type]
    const existingAvailabilityMetric = promClient.register.getSingleMetric(
      'inventory_availability_check_duration_seconds',
    );
    if (existingAvailabilityMetric) {
      this.availabilityCheckDurationSeconds =
        existingAvailabilityMetric as HistogramMetric;
    } else {
      this.availabilityCheckDurationSeconds = new promClient.Histogram({
        name: 'inventory_availability_check_duration_seconds',
        help: 'Duration of product availability checks during ecommerce operations',
        labelNames: ['product_type'],
        buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2],
      });
    }
  }

  /**
   * Registra una actualización de stock.
   * @param productName - Nombre del producto
   * @param operation - Tipo de operación (sale, restock, transfer, adjustment)
   * @param result - Resultado (success, failed, out_of_stock)
   * @param quantityDelta - Cantidad de cambio (positivo o negativo)
   */
  recordStockUpdate(
    productName: string,
    operation: string,
    result: string,
    quantityDelta?: number,
  ): void {
    const normalizedProduct = productName || 'unknown';
    const normalizedOperation = operation || 'unknown';
    const normalizedResult = result || 'unknown';

    this.stockUpdatesTotal
      .labels(normalizedProduct, normalizedOperation, normalizedResult)
      .inc();
  }

  /**
   * Registra la latencia de una consulta de disponibilidad.
   * Usado cuando el cliente verifica stock (carrito, agregar producto, checkout).
   * @param durationSeconds - Tiempo en segundos de la consulta
   * @param productType - Tipo de producto (FARMACO, DISPOSITIVO, etc.)
   */
  recordAvailabilityCheckDuration(
    durationSeconds: number,
    productType: string,
  ): void {
    const normalizedType = productType || 'unknown';
    this.availabilityCheckDurationSeconds
      .labels(normalizedType)
      .observe(durationSeconds);
  }
}
