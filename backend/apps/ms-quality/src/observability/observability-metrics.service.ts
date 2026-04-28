import { Injectable } from '@nestjs/common';

type LabeledHistogramObserver = {
  observe: (value: number) => void;
};

type LabeledCounterObserver = {
  inc: () => void;
};

type LabeledGaugeObserver = {
  inc: (value?: number) => void;
  dec: (value?: number) => void;
};

type HistogramMetric = {
  labels: (...labels: string[]) => LabeledHistogramObserver;
};

type CounterMetric = {
  labels: (...labels: string[]) => LabeledCounterObserver;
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

// eslint-disable-next-line @typescript-eslint/no-require-imports
const promClient = require('prom-client') as PromClientLike;

@Injectable()
export class ObservabilityMetricsService {
  private readonly requestDurationSeconds: HistogramMetric;
  private readonly requestsTotal: CounterMetric;
  private readonly errorsTotal: CounterMetric;
  private readonly inFlightRequests: GaugeMetric;
  private readonly slowRequestsTotal: CounterMetric;
  private readonly slowRequestThresholdSeconds = 1;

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

    const existingRequestsMetric =
      promClient.register.getSingleMetric('app_requests_total');
    if (existingRequestsMetric) {
      this.requestsTotal = existingRequestsMetric as CounterMetric;
    } else {
      this.requestsTotal = new promClient.Counter({
        name: 'app_requests_total',
        help: 'Total number of application requests',
        labelNames: ['transport', 'pattern', 'status'],
      });
    }

    const existingErrorsMetric =
      promClient.register.getSingleMetric('app_errors_total');
    if (existingErrorsMetric) {
      this.errorsTotal = existingErrorsMetric as CounterMetric;
    } else {
      this.errorsTotal = new promClient.Counter({
        name: 'app_errors_total',
        help: 'Total number of failed application requests',
        labelNames: ['transport', 'pattern', 'status'],
      });
    }

    const existingInFlightMetric = promClient.register.getSingleMetric(
      'app_in_flight_requests',
    );
    if (existingInFlightMetric) {
      this.inFlightRequests = existingInFlightMetric as GaugeMetric;
    } else {
      this.inFlightRequests = new promClient.Gauge({
        name: 'app_in_flight_requests',
        help: 'Current number of in-flight requests',
        labelNames: ['transport', 'pattern'],
      });
    }

    const existingSlowRequestsMetric = promClient.register.getSingleMetric(
      'app_slow_requests_total',
    );
    if (existingSlowRequestsMetric) {
      this.slowRequestsTotal = existingSlowRequestsMetric as CounterMetric;
    } else {
      this.slowRequestsTotal = new promClient.Counter({
        name: 'app_slow_requests_total',
        help: 'Total number of requests above slow threshold',
        labelNames: ['transport', 'pattern', 'status'],
      });
    }
  }

  startRequest(transport: string, pattern: string): void {
    const normalizedTransport = transport || 'unknown';
    const normalizedPattern = pattern || 'unknown';

    this.inFlightRequests.labels(normalizedTransport, normalizedPattern).inc();
  }

  finishRequest(transport: string, pattern: string): void {
    const normalizedTransport = transport || 'unknown';
    const normalizedPattern = pattern || 'unknown';

    this.inFlightRequests.labels(normalizedTransport, normalizedPattern).dec();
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

    if (durationSeconds > this.slowRequestThresholdSeconds) {
      this.slowRequestsTotal
        .labels(normalizedTransport, normalizedPattern, normalizedStatus)
        .inc();
    }

    if (normalizedStatus !== 'success') {
      this.errorsTotal
        .labels(normalizedTransport, normalizedPattern, normalizedStatus)
        .inc();
    }
  }
}
