import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { throwError } from 'rxjs';
import { ResourceNotFoundException } from '../exceptions/resource-not-found.exception';
import { ValidationFailedException } from '../exceptions/validation-failed.exception';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    // El mismo filtro sirve para peticiones HTTP y handlers RPC/NATS.
    const contextType = host.getType<'http' | 'rpc'>();
    const instance = this.getInstance(host, contextType);

    if (exception instanceof ResourceNotFoundException) {
      // 404 funcional: warn + debug(stack) para mantener trazabilidad sin ruido de error critico.
      this.logger.warn({
        message: `Recurso no encontrado: url=${instance}, Message: ${exception.message}`,
        service: 'ms-inventory',
        traceId: null,
      });
      this.logger.debug({
        message: exception.message,
        service: 'ms-inventory',
        traceId: null,
        stack: exception.stack,
      });

      return this.respond(host, contextType, HttpStatus.NOT_FOUND, {
        status: HttpStatus.NOT_FOUND,
        title: 'Resource Not Found',
        detail: exception.message,
        instance,
        timestamp: new Date().toISOString(),
        resource: exception.resourceName,
        field: exception.fieldName,
        value: exception.fieldValue,
      });
    }

    if (exception instanceof ValidationFailedException) {
      // 400 funcional: warn + debug(stack) para validaciones o reglas de negocio.
      this.logger.warn({
        message: `Validacion fallida: url=${instance}, Message: ${exception.message}`,
        service: 'ms-inventory',
        traceId: null,
      });
      this.logger.debug({
        message: exception.message,
        service: 'ms-inventory',
        traceId: null,
        stack: exception.stack,
      });

      return this.respond(host, contextType, HttpStatus.BAD_REQUEST, {
        status: HttpStatus.BAD_REQUEST,
        title: 'Validation Failed',
        detail: exception.message,
        instance,
        timestamp: new Date().toISOString(),
        errors: exception.details ?? null,
      });
    }

    if (exception instanceof HttpException) {
      // Fallback para otras HttpException que no sean nuestras excepciones custom.
      const status = exception.getStatus();
      const response = exception.getResponse();
      const detailCandidate =
        typeof response === 'string'
          ? response
          : (response as { message?: string | string[] }).message;
      const detail = detailCandidate ?? exception.message;

      if (status >= 400 && status < 500) {
        // Cliente: warn
        this.logger.warn({
          message: `Validacion fallida: url=${instance}, Message: ${Array.isArray(detail) ? detail.join(', ') : detail}`,
          service: 'ms-inventory',
          traceId: null,
        });
      } else {
        // Servidor: error
        this.logger.error({
          message: `Error inesperado: uri=${instance}, Message: ${Array.isArray(detail) ? detail.join(', ') : detail}`,
          service: 'ms-inventory',
          traceId: null,
        });
      }

      this.logger.debug({
        message: exception.message,
        service: 'ms-inventory',
        traceId: null,
        stack: exception.stack,
      });

      return this.respond(host, contextType, status, {
        status,
        title: status >= 500 ? 'Internal Server Error' : 'Request Error',
        detail,
        instance,
        timestamp: new Date().toISOString(),
      });
    }

    const unknownErrorMessage =
      exception instanceof Error ? exception.message : 'Unknown error';

    // Error inesperado no controlado.
    this.logger.error({
      message: `Error inesperado: uri=${instance}, Message: ${unknownErrorMessage}`,
      service: 'ms-inventory',
      traceId: null,
    });

    if (exception instanceof Error) {
      this.logger.debug({
        message: exception.message,
        service: 'ms-inventory',
        traceId: null,
        stack: exception.stack,
      });
    }

    return this.respond(host, contextType, HttpStatus.INTERNAL_SERVER_ERROR, {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      title: 'Internal Server Error',
      detail: 'Ha ocurrido un error inesperado',
      instance,
      timestamp: new Date().toISOString(),
    });
  }

  private respond(
    host: ArgumentsHost,
    contextType: 'http' | 'rpc',
    status: number,
    payload: Record<string, unknown>,
  ) {
    if (contextType === 'http') {
      // Respuesta normal HTTP cuando el origen fue REST.
      const http = host.switchToHttp();
      const response = http.getResponse<{
        status: (code: number) => {
          json: (body: Record<string, unknown>) => void;
        };
      }>();
      response.status(status).json(payload);
      return;
    }

    // En RPC se devuelve RpcException para que el gateway reciba payload uniforme.
    return throwError(() => new RpcException(payload));
  }

  private getInstance(host: ArgumentsHost, contextType: 'http' | 'rpc') {
    if (contextType === 'http') {
      const request = host.switchToHttp().getRequest<{ url?: string }>();
      return request?.url ?? 'unknown';
    }

    const rpc = host.switchToRpc();
    const context = rpc.getContext<{
      getSubject?: () => string;
      getPattern?: () => string;
    }>();

    return (
      context?.getSubject?.() ??
      context?.getPattern?.() ??
      'rpc-unknown-pattern'
    );
  }
}
