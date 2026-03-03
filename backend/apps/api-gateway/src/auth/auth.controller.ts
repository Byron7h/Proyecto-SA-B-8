import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
  type CanActivate,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthLoginDto } from './dto/auth.dto';
import { RequestMeta } from '../common/decorators/request-meta.decorator';
import { AuthGuard } from './guards/auth.guard';
import { User } from './decorators/user.decorator';
import { Token } from './decorators/token.decorator';
import type { CurrentUser } from './interfaces/current-user.interface';
import type { RequestMeta as RequestMetaType } from '../common/utils/request-meta.util';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(
    @Body() payload: AuthLoginDto,
    @RequestMeta() requestMeta: RequestMetaType,
  ) {
    return this.authService.login(payload as object, requestMeta);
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
}
