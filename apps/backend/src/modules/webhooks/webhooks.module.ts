import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { WebhooksController } from './webhooks.controller';
import { WebhooksProcessor } from './webhooks.processor';
import { ConversationsModule } from '../conversations/conversations.module';

@Module({
  imports: [
    // Register the ingestion queue
    BullModule.registerQueue({
      name: 'webhook-ingest',
    }),
    // Import Conversations to access database logic and reply handling
    ConversationsModule,
  ],
  controllers: [WebhooksController],
  providers: [WebhooksProcessor],
})
export class WebhooksModule {}
