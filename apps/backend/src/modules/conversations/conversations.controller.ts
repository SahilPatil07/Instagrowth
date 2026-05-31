import { Controller, Get, Post, Body, Param, UseGuards, BadRequestException } from '@nestjs/common';
import { ConversationsService } from './conversations.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '@/common/decorators/user.decorator';
import { PrismaService } from '@/integrations/supabase/prisma.service';
import { MetaService } from '@/integrations/meta/meta.service';
import { SenderType } from '@prisma/client';

class SendManualMessageDto {
  text: string;
}

@Controller('conversations')
@UseGuards(AuthGuard)
export class ConversationsController {
  constructor(
    private readonly conversationsService: ConversationsService,
    private readonly prisma: PrismaService,
    private readonly metaService: MetaService
  ) {}

  /**
   * Returns all conversation threads connected to user's Instagram accounts.
   */
  @Get()
  async getConversations(@CurrentUser() user: any) {
    return this.prisma.conversation.findMany({
      where: {
        instagramAccount: {
          userId: user.id,
        },
      },
      include: {
        instagramAccount: {
          select: { username: true },
        },
        messages: {
          orderBy: { timestamp: 'desc' },
          take: 1, // Get the last message preview
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  /**
   * Returns full scrollable message history for a specific conversation.
   */
  @Get(':id/messages')
  async getMessages(@CurrentUser() user: any, @Param('id') id: string) {
    // Access control check
    const convo = await this.prisma.conversation.findFirst({
      where: {
        id,
        instagramAccount: { userId: user.id },
      },
    });

    if (!convo) {
      throw new BadRequestException('Conversation thread not found or access denied');
    }

    return this.prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { timestamp: 'asc' },
    });
  }

  /**
   * Sends a manual message from a human agent, placing the thread in Handover pause mode.
   */
  @Post(':id/messages')
  async sendMessage(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: SendManualMessageDto
  ) {
    const convo = await this.prisma.conversation.findFirst({
      where: {
        id,
        instagramAccount: { userId: user.id },
      },
    });

    if (!convo) {
      throw new BadRequestException('Conversation thread not found or access denied');
    }

    // Send the DM via Instagram API
    const metaResponse = await this.metaService.sendDM(
      convo.instagramAccountId,
      convo.externalUserId,
      body.text
    );

    if (!metaResponse.success) {
      throw new BadRequestException(`Failed to send message via Instagram: ${metaResponse.error}`);
    }

    // Manually pause AI replies by placing into Handover mode
    await this.conversationsService.setHandover(user.id, id);

    // Save message in DB
    return this.prisma.message.create({
      data: {
        conversationId: id,
        senderType: SenderType.HUMAN,
        content: body.text,
      },
    });
  }

  /**
   * Actively triggers a human handover block (pauses AI).
   */
  @Post(':id/handover')
  async triggerHandover(@CurrentUser() user: any, @Param('id') id: string) {
    return this.conversationsService.setHandover(user.id, id);
  }
}
