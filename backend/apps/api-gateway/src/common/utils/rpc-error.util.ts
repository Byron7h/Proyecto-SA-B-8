import { HttpException, HttpStatus } from '@nestjs/common';

type RpcErrorResponse = {
  statusCode?: number;
  message?: string;
};

type RpcErrorShape = {
  response?: RpcErrorResponse;
  message?: string;
};

export function mapRpcError(
  error: unknown,
  fallbackMessage: string,
): HttpException {
  const rpcError = error as RpcErrorShape;
  const statusCode = rpcError?.response?.statusCode ?? HttpStatus.BAD_GATEWAY;
  const message =
    rpcError?.response?.message ?? rpcError?.message ?? fallbackMessage;

  return new HttpException(message, statusCode);
}
