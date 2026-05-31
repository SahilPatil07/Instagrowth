import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { AutomationsService } from './automations.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '@/common/decorators/user.decorator';
import { AutomationType, AutomationStatus } from '@prisma/client';

class CreateAutomationDto {
  instagramAccountId: string;
  type: AutomationType;
  name: string;
  triggerKeyword?: string;
  dmMessageTemplate?: string;
  aiPrompt?: string;
}

class UpdateAutomationDto {
  name?: string;
  status?: AutomationStatus;
  triggerKeyword?: string;
  dmMessageTemplate?: string;
  aiPrompt?: string;
}

@Controller('automations')
@UseGuards(AuthGuard)
export class AutomationsController {
  constructor(private readonly automationsService: AutomationsService) {}

  @Post()
  async create(@CurrentUser() user: any, @Body() body: CreateAutomationDto) {
    return this.automationsService.createAutomation(user.id, body);
  }

  @Get()
  async findAll(@CurrentUser() user: any) {
    return this.automationsService.getAutomations(user.id);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: UpdateAutomationDto
  ) {
    return this.automationsService.updateAutomation(user.id, id, body);
  }

  @Delete(':id')
  async remove(@CurrentUser() user: any, @Param('id') id: string) {
    return this.automationsService.deleteAutomation(user.id, id);
  }
}
