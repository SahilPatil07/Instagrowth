import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/integrations/supabase/prisma.service';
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

@Injectable()
export class AutomationsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a new automation rule.
   */
  async createAutomation(userId: string, dto: CreateAutomationDto) {
    // Verify the account belongs to the user
    const account = await this.prisma.instagramAccount.findFirst({
      where: { id: dto.instagramAccountId, userId },
    });

    if (!account) {
      throw new BadRequestException('Invalid Instagram account selection');
    }

    // Keyword is mandatory for COMMENT_TO_DM and KEYWORD_REPLY
    if (
      (dto.type === AutomationType.COMMENT_TO_DM || dto.type === AutomationType.KEYWORD_REPLY) &&
      !dto.triggerKeyword
    ) {
      throw new BadRequestException('Trigger keyword is required for this automation type');
    }

    // Format keyword to uppercase for easy matching
    const triggerKeyword = dto.triggerKeyword ? dto.triggerKeyword.trim().toUpperCase() : null;

    return this.prisma.automation.create({
      data: {
        instagramAccountId: dto.instagramAccountId,
        userId,
        type: dto.type,
        name: dto.name,
        triggerKeyword,
        dmMessageTemplate: dto.dmMessageTemplate,
        aiPrompt: dto.aiPrompt,
        status: AutomationStatus.ACTIVE,
      },
    });
  }

  /**
   * Retrieves all automations for a given user.
   */
  async getAutomations(userId: string) {
    return this.prisma.automation.findMany({
      where: { userId },
      include: {
        instagramAccount: {
          select: {
            username: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Updates an automation configuration.
   */
  async updateAutomation(userId: string, id: string, dto: UpdateAutomationDto) {
    const automation = await this.prisma.automation.findFirst({
      where: { id, userId },
    });

    if (!automation) {
      throw new NotFoundException('Automation rule not found');
    }

    const triggerKeyword = dto.triggerKeyword ? dto.triggerKeyword.trim().toUpperCase() : undefined;

    return this.prisma.automation.update({
      where: { id },
      data: {
        ...dto,
        triggerKeyword,
      },
    });
  }

  /**
   * Deletes an automation.
   */
  async deleteAutomation(userId: string, id: string) {
    const automation = await this.prisma.automation.findFirst({
      where: { id, userId },
    });

    if (!automation) {
      throw new NotFoundException('Automation rule not found');
    }

    await this.prisma.automation.delete({
      where: { id },
    });

    return { success: true };
  }
}
