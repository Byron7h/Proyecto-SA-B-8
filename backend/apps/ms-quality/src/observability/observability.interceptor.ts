import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize, tap } from 'rxjs/operators';
import { PATTERN_METADATA } from '@nestjs/microservices/constants';
import { ObservabilityMetricsService } from './observability-metrics.service';

@Injectable()
export class ObservabilityInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: ObservabilityMetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const contextType = context.getType<'http' | 'rpc' | 'ws'>();
    if (contextType !== 'http' && contextType !== 'rpc') {
      return next.handle();
    }

    const startedAt = process.hrtime.bigint();
    const transport = contextType;
    const pattern = this.resolvePattern(context, contextType);

    if (transport === 'http' && pattern === '/metrics') {
      return next.handle();
    }

    this.metricsService.startRequest(transport, pattern);

    const observe = (status: string) => {
      const elapsedNanoseconds = process.hrtime.bigint() - startedAt;
      const durationSeconds = Number(elapsedNanoseconds) / 1_000_000_000;
      this.metricsService.observeRequest(
        transport,
        pattern,
        status,
        durationSeconds,
      );
    };

    return next.handle().pipe(
      tap(() => observe('success')),
      catchError((error: unknown) => {
        observe(this.resolveErrorStatus(error));
        return throwError(() => error);
      }),
      finalize(() => this.metricsService.finishRequest(transport, pattern)),
    );
  }

  private resolvePattern(
    context: ExecutionContext,
    contextType: 'http' | 'rpc' | 'ws',
  ): string {
    if (contextType === 'http') {
      const request = context.switchToHttp().getRequest<{
        baseUrl?: string;
        route?: { path?: string };
        path?: string;
        url?: string;
      }>();
      const routePath = request?.route?.path;
      if (routePath) {
        return `${request.baseUrl ?? ''}${routePath}`;
      }

      return (request?.path ?? request?.url ?? 'unknown').split('?')[0];
    }

    const metadataPattern = Reflect.getMetadata(
      PATTERN_METADATA,
      context.getHandler(),
    ) as string | { cmd?: string; event?: string } | undefined;

    if (typeof metadataPattern === 'string') {
      return metadataPattern;
    }

    if (metadataPattern?.cmd) {
      return metadataPattern.cmd;
    }

    if (metadataPattern?.event) {
      return metadataPattern.event;
    }

    return context.getHandler()?.name ?? 'unknown';
  }

  private resolveErrorStatus(error: unknown): string {
    if (
      typeof error === 'object' &&
      error !== null &&
      'status' in error &&
      typeof (error as { status: number }).status === 'number'
    ) {
      return String((error as { status: number }).status);
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'getStatus' in error &&
      typeof (error as { getStatus: () => number }).getStatus === 'function'
    ) {
      return String((error as { getStatus: () => number }).getStatus());
    }

    return 'error';
  }
}
