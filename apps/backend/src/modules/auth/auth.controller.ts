import { Controller, Post, Get, Body, UseGuards, Query } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import { CurrentUser } from '@/common/decorators/user.decorator';

class MetaCallbackDto {
  code: string;
  redirectUri: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('meta/callback')
  @UseGuards(AuthGuard)
  async metaCallback(@CurrentUser() user: any, @Body() body: MetaCallbackDto) {
    return this.authService.handleMetaCallback(user.id, body.code, body.redirectUri);
  }

  @Get('profile')
  @UseGuards(AuthGuard)
  async getProfile(@CurrentUser() user: any) {
    return {
      userId: user.id,
      email: user.email,
    };
  }
}
