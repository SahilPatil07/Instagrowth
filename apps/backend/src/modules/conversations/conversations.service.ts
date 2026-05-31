import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/integrations/supabase/prisma.service';
import { MetaService } from '@/integrations/meta/meta.service';
import { GeminiService } from '@/integrations/ai/gemini.service';
import { AutomationType, SenderType } from '@prisma/client';

@Injectable()
export class ConversationsService {
  private readonly logger = new Logger(ConversationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly metaService: MetaService,
    private readonly geminiService: GeminiService
  ) {}

  /**
   * Processes an incoming comment webhook.
   * Checks for matched COMMENT_TO_DM rules, replies to comment, and sends direct messages.
   */
  async handleIncomingComment(
    instagramId: string,
    commentId: string,
    commentText: string,
    externalUserId: string,
    username: string
  ) {
    // 1. Fetch the IG account profile
    const account = await this.prisma.instagramAccount.findUnique({
      where: { instagramId },
    });

    if (!account) return;

    // 2. Scan active COMMENT_TO_DM automations
    const textUpper = commentText.trim().toUpperCase();
    const automation = await this.prisma.automation.findFirst({
      where: {
        instagramAccountId: account.id,
        type: AutomationType.COMMENT_TO_DM,
        status: 'ACTIVE',
      },
    });

    if (!automation || !automation.triggerKeyword) return;

    // Check if the comment text contains the trigger word
    if (textUpper.includes(automation.triggerKeyword)) {
      this.logger.log(`Found matching COMMENT_TO_DM automation: ${automation.name}`);

      // 3. Post a comment reply (e.g. "Just sent you a DM! 📬")
      const commentReplyText = "Just sent you a DM! 📬 Check your inbox.";
      await this.metaService.replyToComment(account.id, commentId, commentReplyText);

      // 4. Send the DM with the template content
      const dmText = automation.dmMessageTemplate || "Hey! Here's the details you requested.";
      await this.metaService.sendDM(account.id, externalUserId, dmText);

      // 5. Save in database analytics
      await this.prisma.analyticsEvent.create({
        data: {
          instagramAccountId: account.id,
          type: 'COMMENT_TO_DM',
          metadata: {
            commentId,
            mediaId: commentId,
            keyword: automation.triggerKeyword,
            externalUserId,
          },
        },
      });
    }
  }

  /**
   * Processes an incoming Direct Message.
   * Supports: Handover check, Keyword triggers, and generative AI fallback.
   */
  async handleIncomingDM(
    instagramId: string,
    externalUserId: string,
    messageText: string,
    username?: string
  ) {
    // 1. Fetch the IG account profile
    const account = await this.prisma.instagramAccount.findUnique({
      where: { instagramId },
    });

    if (!account) return;

    // 2. Fetch or create the conversation thread
    let conversation = await this.prisma.conversation.findUnique({
      where: {
        instagramAccountId_externalUserId: {
          instagramAccountId: account.id,
          externalUserId,
        },
      },
    });

    if (!conversation) {
      conversation = await this.prisma.conversation.create({
        data: {
          instagramAccountId: account.id,
          externalUserId,
          username,
        },
      });
    }

    // 3. Check for active human handover
    if (conversation.status === 'HANDOVER') {
      if (conversation.handoverExpiresAt && conversation.handoverExpiresAt > new Date()) {
        this.logger.log(`Handover active for user ${externalUserId}. Skipping automation.`);
        
        // Save incoming message in database only
        await this.saveMessage(conversation.id, SenderType.USER, messageText);
        return;
      } else {
        // Handover expired, resume automation
        await this.prisma.conversation.update({
          where: { id: conversation.id },
          data: { status: 'ACTIVE', handoverExpiresAt: null },
        });
      }
    }

    // Save incoming user message
    await this.saveMessage(conversation.id, SenderType.USER, messageText);

    // 4. Scan active KEYWORD_REPLY automations
    const textUpper = messageText.trim().toUpperCase();
    const keywordAutomation = await this.prisma.automation.findFirst({
      where: {
        instagramAccountId: account.id,
        type: AutomationType.KEYWORD_REPLY,
        status: 'ACTIVE',
        triggerKeyword: textUpper,
      },
    });

    if (keywordAutomation) {
      const reply = keywordAutomation.dmMessageTemplate || "Thanks for getting in touch!";
      
      // Send DM reply
      await this.metaService.sendDM(account.id, externalUserId, reply);
      
      // Save bot response
      await this.saveMessage(conversation.id, SenderType.BOT, reply);

      // Track analytics
      await this.trackEvent(account.id, 'KEYWORD_REPLY', { keyword: textUpper });
      return;
    }

    // 5. Scan active AI_AGENT automations
    const aiAutomation = await this.prisma.automation.findFirst({
      where: {
        instagramAccountId: account.id,
        type: AutomationType.AI_AGENT,
        status: 'ACTIVE',
      },
    });

    if (aiAutomation) {
      const systemPrompt = aiAutomation.aiPrompt || "You are a professional assistant for our Instagram account. Keep answers helpful and short.";

      // Fetch last 6 messages for chat history context
      const dbMessages = await this.prisma.message.findMany({
        where: { conversationId: conversation.id },
        orderBy: { timestamp: 'desc' },
        take: 6,
      });

      // Map to Gemini history format (oldest first)
      const chatHistory = dbMessages
        .reverse()
        .filter((m) => m.content !== messageText) // Skip current incoming message
        .map((m) => ({
          role: (m.senderType === SenderType.USER ? 'user' : 'model') as 'user' | 'model',
          text: m.content,
        }));

      // Generate response via AI
      const aiReply = await this.geminiService.generateResponse(systemPrompt, chatHistory, messageText);

      // Send generated response via Meta API
      await this.metaService.sendDM(account.id, externalUserId, aiReply);

      // Save bot response
      await this.saveMessage(conversation.id, SenderType.BOT, aiReply);

      // Track analytics
      await this.trackEvent(account.id, 'AI_REPLY_SENT', { wordCount: aiReply.split(' ').length });
    }
  }

  /**
   * Manually sets a conversation status to HANDOVER, pausing automation for 24 hours.
   */
  async setHandover(userId: string, conversationId: string) {
    const convo = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { instagramAccount: true },
    });

    if (!convo || convo.instagramAccount.userId !== userId) {
      throw new Error('Conversation not found or access denied');
    }

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        status: 'HANDOVER',
        handoverExpiresAt: tomorrow,
      },
    });

    await this.trackEvent(convo.instagramAccountId, 'HANDOVER', { conversationId });
    return { success: true, expiresAt: tomorrow };
  }

  /**
   * Save a message record in the database.
   */
  private async saveMessage(conversationId: string, senderType: SenderType, content: string) {
    return this.prisma.message.create({
      data: {
        conversationId,
        senderType,
        content,
      },
    });
  }

  /**
   * Record a custom analytics event.
   */
  private async trackEvent(instagramAccountId: string, type: string, metadata?: any) {
    return this.prisma.analyticsEvent.create({
      data: {
        instagramAccountId,
        type,
        metadata,
      },
    });
  }
}
