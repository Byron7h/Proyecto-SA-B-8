import type { Request } from 'express';

export type RequestMeta = {
  ipAddress?: string;
  userAgent?: string;
};

export function getRequestMeta(request: Request): RequestMeta {
  const forwardedFor = request.headers['x-forwarded-for'];
  const ipFromProxy = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : forwardedFor?.split(',')[0]?.trim();

  return {
    ipAddress: ipFromProxy ?? request.ip,
    userAgent: request.headers['user-agent'],
  };
}
