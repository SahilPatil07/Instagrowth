import { Module } from '@nestjs/common';
import { ConversationsService } from './conversations.service';
import { ConversationsController } from './conversations.controller';
import { PrismaService } from '@/integrations/supabase/prisma.service';
import { MetaService } from '@/integrations/meta/meta.service';
import { GeminiService } from '@/integrations/ai/gemini.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [ConversationsController],
  providers: [ConversationsService, PrismaService, MetaService, GeminiService],
  exports: [ConversationsService],
})
export class ConversationsModule {}
