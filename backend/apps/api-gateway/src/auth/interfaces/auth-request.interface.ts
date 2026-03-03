import type { Request } from 'express';
import type { CurrentUser } from './current-user.interface';

export interface AuthRequest extends Request {
  user?: CurrentUser;
  token?: string;
}
