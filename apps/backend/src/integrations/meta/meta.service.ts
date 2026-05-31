import { Injectable, Logger } from '@nestjs/common';
import { AuthService } from '@/modules/auth/auth.service';

@Injectable()
export class MetaService {
  private readonly logger = new Logger(MetaService.name);

  constructor(private readonly authService: AuthService) {}

  /**
   * Send a Direct Message (DM) to an Instagram User.
   */
  async sendDM(instagramAccountId: string, recipientId: string, text: string) {
    try {
      const accessToken = await this.authService.decryptAccountToken(instagramAccountId);
      const url = `https://graph.facebook.com/v20.0/me/messages?access_token=${accessToken}`;

      const payload = {
        recipient: { id: recipientId },
        message: { text },
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json() as any;

      if (data.error) {
        this.logger.error(`Failed to send DM to ${recipientId}:`, data.error);
        return { success: false, error: data.error };
      }

      this.logger.log(`DM sent successfully to recipient ${recipientId}`);
      return { success: true, messageId: data.message_id };
    } catch (err) {
      this.logger.error('Meta Send DM Exception:', err);
      return { success: false, error: err.message };
    }
  }

  /**
   * Reply to a comment on a Reel, Post, or Video.
   */
  async replyToComment(instagramAccountId: string, commentId: string, text: string) {
    try {
      const accessToken = await this.authService.decryptAccountToken(instagramAccountId);
      const url = `https://graph.facebook.com/v20.0/${commentId}/replies?access_token=${accessToken}`;

      const payload = { message: text };

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json() as any;

      if (data.error) {
        this.logger.error(`Failed to reply to comment ${commentId}:`, data.error);
        return { success: false, error: data.error };
      }

      this.logger.log(`Comment reply posted successfully for comment ${commentId}`);
      return { success: true, replyId: data.id };
    } catch (err) {
      this.logger.error('Meta Comment Reply Exception:', err);
      return { success: false, error: err.message };
    }
  }
}
