import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '@/common/decorators/user.decorator';

class UpdateProfileDto {
  name?: string;
  avatarUrl?: string;
}

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getMe(@CurrentUser() user: any) {
    // Sync user data dynamically on fetch to ensure local representation exists
    await this.usersService.syncUser(user.id, user.email);
    return this.usersService.getUserProfile(user.id);
  }

  @Patch('me')
  async updateProfile(@CurrentUser() user: any, @Body() body: UpdateProfileDto) {
    return this.usersService.updateProfile(user.id, body);
  }
}
