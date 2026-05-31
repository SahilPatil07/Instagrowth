import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { ConversationsService } from '../conversations/conversations.service';

@Processor('webhook-ingest')
export class WebhooksProcessor extends WorkerHost {
  private readonly logger = new Logger(WebhooksProcessor.name);

  constructor(private readonly conversationsService: ConversationsService) {
    super();
  }

  /**
   * Processes a queued Meta webhook event job.
   */
  async process(job: Job<any, any, string>): Promise<any> {
    const payload = job.data;

    if (payload.object !== 'instagram') {
      this.logger.debug('Skipping non-instagram webhook event');
      return;
    }

    try {
      // Loop through all entries in the webhook
      for (const entry of payload.entry || []) {
        const instagramAccountId = entry.id; // Target IG Account ID

        // 1. Check for Comments/Mentions updates
        if (entry.changes) {
          for (const change of entry.changes) {
            if (change.field === 'comments') {
              const commentVal = change.value;
              const commentId = commentVal.id;
              const commentText = commentVal.text;
              const customerId = commentVal.from?.id;
              const username = commentVal.from?.username;

              if (commentText && customerId) {
                this.logger.log(`Processing comment trigger from ${username}: "${commentText}"`);
                await this.conversationsService.handleIncomingComment(
                  instagramAccountId,
                  commentId,
                  commentText,
                  customerId,
                  username
                );
              }
            }
          }
        }

        // 2. Check for Direct Message updates
        if (entry.messaging) {
          for (const messageEvent of entry.messaging) {
            const senderId = messageEvent.sender?.id;
            const messageVal = messageEvent.message;

            // Ensure it's not a message sent by the bot itself to prevent loops
            if (senderId && messageVal && !messageVal.is_echo) {
              const messageText = messageVal.text;
              
              if (messageText) {
                this.logger.log(`Processing DM trigger from sender ${senderId}: "${messageText}"`);
                await this.conversationsService.handleIncomingDM(
                  instagramAccountId,
                  senderId,
                  messageText,
                  'instagram_user' // Webhook username is usually fetched via profile API, default placeholder
                );
              }
            }
          }
        }
      }
    } catch (err) {
      this.logger.error('Failed to process webhook job:', err);
      throw err; // Throw to trigger automatic BullMQ retry
    }
  }
}
