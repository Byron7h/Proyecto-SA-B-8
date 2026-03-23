import { ArgumentsHost, Catch, HttpException, HttpStatus } from '@nestjs/common';
import { RpcExceptionFilter } from '@nestjs/microservices';
import { Observable, throwError } from 'rxjs';

@Catch()
export class RpcHttpExceptionFilter implements RpcExceptionFilter {
  catch(exception: unknown, _host: ArgumentsHost): Observable<never> {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const response = exception.getResponse();
      const message =
        typeof response === 'string'
          ? response
          : Array.isArray((response as { message?: unknown }).message)
            ? (response as { message: unknown[] }).message.join(', ')
            : ((response as { message?: string }).message ?? exception.message);

      return throwError(() => ({
        statusCode,
        message,
      }));
    }

    if (exception instanceof Error) {
      return throwError(() => ({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: exception.message,
      }));
    }

    return throwError(() => ({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    }));
  }
}