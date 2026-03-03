import {
  Body,
  Controller,
  Get,
  Inject,
  Post,
  UseGuards,
  type CanActivate,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  AuthForgotPasswordDto,
  AuthLoginDto,
  AuthResendPasswordSetupDto,
  AuthResendVerificationDto,
  AuthResetPasswordDto,
  AuthSetInitialPasswordDto,
  AuthVerifyEmailDto,
} from './dto/auth.dto';
import { RequestMeta } from '../common/decorators/request-meta.decorator';
import { AuthGuard } from './guards/auth.guard';
import { User } from './decorators/user.decorator';
import { Token } from './decorators/token.decorator';
import type { CurrentUser } from './interfaces/current-user.interface';
import type { RequestMeta as RequestMetaType } from '../common/utils/request-meta.util';
import { firstValueFrom } from 'rxjs';
import { mapRpcError } from '../common/utils/rpc-error.util';
import { MS_USERS_SERVICE } from '../config/services';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(MS_USERS_SERVICE)
    private readonly msUsersClient: ClientProxy,
  ) {}

  @Post('login')
  login(
    @Body() payload: AuthLoginDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.auth.login', {
      ...payload,
      requestMeta,
    });
  }

  @Post('verify-email')
  verifyEmail(
    @Body() payload: AuthVerifyEmailDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.auth.verify.email', {
      ...payload,
      requestMeta,
    });
  }

  @Post('resend-verification')
  resendVerification(
    @Body() payload: AuthResendVerificationDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.auth.resend.verification', {
      ...payload,
      requestMeta,
    });
  }

  @Post('resend-password-setup')
  resendPasswordSetup(
    @Body() payload: AuthResendPasswordSetupDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.auth.resend.password.setup', {
      ...payload,
      requestMeta,
    });
  }

  @Post('forgot-password')
  forgotPassword(
    @Body() payload: AuthForgotPasswordDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.auth.forgot.password', {
      ...payload,
      requestMeta,
    });
  }

  @Post('reset-password')
  resetPassword(
    @Body() payload: AuthResetPasswordDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.auth.reset.password', {
      ...payload,
      requestMeta,
    });
  }

  @Post('set-initial-password')
  setInitialPassword(
    @Body() payload: AuthSetInitialPasswordDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ): Promise<Record<string, unknown>> {
    return this.forward('users.auth.set.initial.password', {
      ...payload,
      requestMeta,
    });
  }

  @UseGuards(AuthGuard as unknown as CanActivate)
  @Get('verify')
  verify(@User() user: CurrentUser, @Token() token: string) {
    return {
      statusCode: 200,
      message: 'Token válido',
      data: {
        user,
        token,
      },
    };
  }

  private async forward(
    pattern: string,
    payload: object,
  ): Promise<Record<string, unknown>> {
    try {
      return await firstValueFrom(
        this.msUsersClient.send<Record<string, unknown>>(pattern, payload),
      );
    } catch (error) {
      throw mapRpcError(error, 'Error al comunicarse con ms-users');
    }
  }
}
