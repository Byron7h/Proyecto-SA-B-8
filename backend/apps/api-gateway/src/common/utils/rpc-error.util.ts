import { HttpException, HttpStatus } from '@nestjs/common';

type RpcErrorResponse = {
  statusCode?: number;
  status?: number;
  code?: number;
  message?: string | string[];
};

type RpcErrorShape = {
  statusCode?: number;
  status?: number;
  code?: number;
  error?: RpcErrorResponse;
  response?: RpcErrorResponse;
  cause?: RpcErrorResponse;
  message?: string | RpcErrorResponse;
};

function parseMessageAsObject(message: unknown): RpcErrorResponse | null {
  if (typeof message !== 'string') {
    return null;
  }

  try {
    const parsed = JSON.parse(message) as RpcErrorResponse;
    return typeof parsed === 'object' && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeMessage(message: unknown): string | undefined {
  if (typeof message === 'string') {
    return message;
  }

  if (Array.isArray(message)) {
    const items = message.filter(
      (item): item is string => typeof item === 'string' && item.trim().length > 0,
    );
    return items.length ? items.join(', ') : undefined;
  }

  return undefined;
}

function pickStatusCode(error: RpcErrorShape): number {
  const parsedMessage = parseMessageAsObject(error?.message);

  const candidates = [
    error?.statusCode,
    error?.status,
    error?.code,
    error?.response?.statusCode,
    error?.response?.status,
    error?.response?.code,
    error?.error?.statusCode,
    error?.error?.status,
    error?.error?.code,
    error?.cause?.statusCode,
    error?.cause?.status,
    error?.cause?.code,
    typeof error?.message === 'object' ? error.message?.statusCode : undefined,
    typeof error?.message === 'object' ? error.message?.status : undefined,
    typeof error?.message === 'object' ? error.message?.code : undefined,
    parsedMessage?.statusCode,
    parsedMessage?.status,
    parsedMessage?.code,
  ];

  const statusCode = candidates.find(
    (candidate) => Number.isInteger(candidate) && candidate! >= 100,
  );

  return statusCode ?? HttpStatus.BAD_GATEWAY;
}

function pickMessage(error: RpcErrorShape, fallbackMessage: string): string {
  const parsedMessage = parseMessageAsObject(error?.message);

  const candidates = [
    error?.response?.message,
    error?.error?.message,
    error?.cause?.message,
    parsedMessage?.message,
    typeof error?.message === 'object' ? error.message?.message : error?.message,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeMessage(candidate);
    if (normalized) {
      return normalized;
    }
  }

  return fallbackMessage;
}

export function mapRpcError(
  error: unknown,
  fallbackMessage: string,
): HttpException {
  const rpcError = error as RpcErrorShape;
  const statusCode = pickStatusCode(rpcError);
  const message = pickMessage(rpcError, fallbackMessage);

  return new HttpException(message, statusCode);
}
