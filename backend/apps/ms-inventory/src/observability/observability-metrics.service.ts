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
  register: {
    getSingleMetric: (name: string) => unknown;
  };
};

const promClient = require('prom-client') as PromClientLike;

@Injectable()
export class ObservabilityMetricsService {
  private readonly requestDurationSeconds: HistogramMetric;
  private readonly requestsTotal: CounterMetric;
  private readonly errorsTotal: CounterMetric;

  constructor() {
    const existingDurationMetric = promClient.register.getSingleMetric(
      'app_request_duration_seconds',
    );
    if (existingDurationMetric) {
      this.requestDurationSeconds = existingDurationMetric as HistogramMetric;
    } else {
      this.requestDurationSeconds = new promClient.Histogram({
        name: 'app_request_duration_seconds',
        help: 'Duration of application requests in seconds',
        labelNames: ['transport', 'pattern', 'status'],
        buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
      });
    }

    const existingRequestsMetric = promClient.register.getSingleMetric(
      'app_requests_total',
    );
    if (existingRequestsMetric) {
      this.requestsTotal = existingRequestsMetric as CounterMetric;
    } else {
      this.requestsTotal = new promClient.Counter({
        name: 'app_requests_total',
        help: 'Total number of application requests',
        labelNames: ['transport', 'pattern', 'status'],
      });
    }

    const existingErrorsMetric = promClient.register.getSingleMetric(
      'app_errors_total',
    );
    if (existingErrorsMetric) {
      this.errorsTotal = existingErrorsMetric as CounterMetric;
    } else {
      this.errorsTotal = new promClient.Counter({
        name: 'app_errors_total',
        help: 'Total number of failed application requests',
        labelNames: ['transport', 'pattern', 'status'],
      });
    }
  }

  observeRequest(
    transport: string,
    pattern: string,
    status: string,
    durationSeconds: number,
  ): void {
    const normalizedTransport = transport || 'unknown';
    const normalizedPattern = pattern || 'unknown';
    const normalizedStatus = status || 'unknown';

    this.requestDurationSeconds
      .labels(normalizedTransport, normalizedPattern, normalizedStatus)
      .observe(durationSeconds);
    this.requestsTotal
      .labels(normalizedTransport, normalizedPattern, normalizedStatus)
      .inc();

    if (normalizedStatus !== 'success') {
      this.errorsTotal
        .labels(normalizedTransport, normalizedPattern, normalizedStatus)
        .inc();
    }
  }
}