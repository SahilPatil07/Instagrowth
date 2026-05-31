import { Controller, Get, Post, Query, Body, ForbiddenException, Logger, HttpCode } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Controller('webhooks/meta')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(
    private readonly config: ConfigService,
    @InjectQueue('webhook-ingest') private readonly webhookQueue: Queue
  ) {}

  /**
   * Meta Webhook Verification Endpoint.
   * Responds to hub challenge when setting up webhooks in Meta App Developer Dashboard.
   */
  @Get()
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.challenge') challenge: string,
    @Query('hub.verify_token') verifyToken: string
  ) {
    const localVerifyToken = this.config.get<string>('META_VERIFY_TOKEN');

    if (mode === 'subscribe' && verifyToken === localVerifyToken) {
      this.logger.log('Meta Webhook verified successfully.');
      return challenge; // Return challenge raw as response
    }
    
    this.logger.warn('Meta Webhook verification failed.');
    throw new ForbiddenException('Verification token mismatch');
  }

  /**
   * Meta Webhook Payload Receiver.
   * Immediately adds the request body to the BullMQ queue and acknowledges Meta with 200 OK.
   */
  @Post()
  @HttpCode(200)
  async handleWebhook(@Body() body: any) {
    this.logger.log('Received Meta Webhook event.');
    
    // Push payload to Redis background queue to process asynchronously
    await this.webhookQueue.add('process-event', body, {
      removeOnComplete: true,
      removeOnFail: 100, // Keep last 100 failed for debugging
    });

    // Return fast to prevent timeout
    return { status: 'EVENT_RECEIVED' };
  }
}
