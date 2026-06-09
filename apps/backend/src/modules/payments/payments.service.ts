import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/integrations/supabase/prisma.service';
import * as crypto from 'crypto';
import { SubscriptionTier } from '@prisma/client';

// Simple plans structure in INR (amounts in paise: Rs 1 = 100 paise)
export const PLANS_CONFIG = {
  STARTER: { name: 'Starter Growth Plan', amount: 149900, tier: SubscriptionTier.STARTER },
  GROWTH: { name: 'Creator Pro Plan', amount: 399900, tier: SubscriptionTier.GROWTH },
  AGENCY_PRO: { name: 'Agency Pro Scale', amount: 999900, tier: SubscriptionTier.AGENCY_PRO },
};

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private razorpay: any;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService
  ) {
    const keyId = this.config.get<string>('RAZORPAY_KEY_ID');
    const keySecret = this.config.get<string>('RAZORPAY_KEY_SECRET');

    if (keyId && keySecret) {
      // Dynamically load Razorpay SDK
      const Razorpay = require('razorpay');
      this.razorpay = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });
    } else {
      this.logger.warn('Razorpay credentials missing. Payment services running in offline mockup mode.');
    }
  }

  /**
   * Generates a new Razorpay subscription link for the user.
   */
  async createSubscription(userId: string, tierKey: 'STARTER' | 'GROWTH' | 'AGENCY_PRO') {
    const planDetail = PLANS_CONFIG[tierKey];
    if (!planDetail) {
      throw new BadRequestException('Invalid subscription tier selection');
    }

    const keyId = this.config.get<string>('RAZORPAY_KEY_ID');
    if (!this.razorpay) {
      // Mockup mode for development without active keys
      this.logger.log(`Mocking subscription creation for user ${userId} to tier ${tierKey}`);
      
      const mockSubId = `sub_mock_${Math.random().toString(36).substring(7)}`;
      await this.prisma.subscription.create({
        data: {
          userId,
          razorpaySubscriptionId: mockSubId,
          status: 'ACTIVE',
          planId: tierKey,
          startAt: new Date(),
          expireAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        },
      });

      // Update user tier directly in DB
      await this.prisma.user.update({
        where: { id: userId },
        data: { subscriptionTier: planDetail.tier },
      });

      return {
        subscriptionId: mockSubId,
        checkoutUrl: `https://checkout.razorpay.com/mock?sub_id=${mockSubId}`,
        mode: 'mock',
      };
    }

    try {
      // 1. Create a Razorpay plan dynamically if not present, or fetch plan ID.
      // In production, you would pre-create plans in Razorpay Dashboard.
      // We will create/retrieve a Plan via Razorpay API here.
      const plan = await this.razorpay.plans.create({
        period: 'monthly',
        interval: 1,
        item: {
          name: planDetail.name,
          amount: planDetail.amount,
          currency: 'INR',
        },
      });

      // 2. Create the subscription instance
      const subscription = await this.razorpay.subscriptions.create({
        plan_id: plan.id,
        total_count: 12, // 12 cycles (1 year)
        quantity: 1,
        customer_notify: 1, // Let Razorpay handle pre-debit notifications
      });

      // 3. Save pending record locally in DB
      await this.prisma.subscription.create({
        data: {
          userId,
          razorpaySubscriptionId: subscription.id,
          status: 'PENDING',
          planId: plan.id,
        },
      });

      return {
        subscriptionId: subscription.id,
        keyId, // Needed by frontend Razorpay checkout widget
        mode: 'production',
      };
    } catch (err) {
      this.logger.error('Razorpay subscription error:', err);
      throw new BadRequestException(`Razorpay gateway error: ${err.message}`);
    }
  }

  /**
   * Verify callback payment signatures from frontend checkout response.
   */
  async verifyPaymentSignature(
    userId: string,
    razorpayPaymentId: string,
    razorpaySubscriptionId: string,
    razorpaySignature: string
  ) {
    const keySecret = this.config.get<string>('RAZORPAY_KEY_SECRET');
    if (!keySecret) {
      // Bypass signature checking in development mock mode
      return { verified: true };
    }

    const payload = `${razorpayPaymentId}|${razorpaySubscriptionId}`;
    const generatedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(payload)
      .digest('hex');

    const verified = generatedSignature === razorpaySignature;

    if (verified) {
      // Log successful transaction
      await this.prisma.payment.upsert({
        where: { razorpayPaymentId },
        update: { status: 'SUCCESS', signatureVerified: true },
        create: {
          userId,
          razorpayPaymentId,
          amount: 0, // Filled during webhook verification
          status: 'SUCCESS',
          signatureVerified: true,
        },
      });

      // Upgrade local subscription status
      await this.prisma.subscription.update({
        where: { razorpaySubscriptionId },
        data: { status: 'ACTIVE', startAt: new Date() },
      });
    }

    return { verified };
  }

  /**
   * Handle background webhook events from Razorpay.
   */
  async handleRazorpayWebhook(payload: any, signatureHeader: string) {
    const webhookSecret = this.config.get<string>('RAZORPAY_WEBHOOK_SECRET');
    
    if (webhookSecret && signatureHeader) {
      // Secure check: Verify webhook signature integrity
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(JSON.stringify(payload))
        .digest('hex');

      if (expectedSignature !== signatureHeader) {
        this.logger.error('Razorpay Webhook Signature Mismatch');
        throw new BadRequestException('Signature mismatch');
      }
    }

    const event = payload.event;
    const dataObj = payload.payload;

    this.logger.log(`Received Razorpay webhook event: ${event}`);

    try {
      if (event === 'subscription.charged') {
        const subData = dataObj.subscription.entity;
        const paymentData = dataObj.payment.entity;

        const razorpaySubscriptionId = subData.id;
        const razorpayPaymentId = paymentData.id;
        const amount = paymentData.amount; // In paise

        // Locate local subscription record
        const localSub = await this.prisma.subscription.findUnique({
          where: { razorpaySubscriptionId },
          include: { user: true },
        });

        if (localSub) {
          // Update expiry dates and status
          const expireAt = new Date(subData.current_end * 1000);
          await this.prisma.subscription.update({
            where: { razorpaySubscriptionId },
            data: { status: 'ACTIVE', expireAt },
          });

          // Log payment transaction detail
          await this.prisma.payment.create({
            data: {
              userId: localSub.userId,
              subscriptionId: localSub.id,
              razorpayPaymentId,
              amount,
              status: 'SUCCESS',
              signatureVerified: true,
            },
          });

          // Sync user subscription tier matching config
          let matchedTier: SubscriptionTier = SubscriptionTier.STARTER;
          if (amount >= PLANS_CONFIG.AGENCY_PRO.amount) {
            matchedTier = SubscriptionTier.AGENCY_PRO;
          } else if (amount >= PLANS_CONFIG.GROWTH.amount) {
            matchedTier = SubscriptionTier.GROWTH;
          }

          await this.prisma.user.update({
            where: { id: localSub.userId },
            data: { subscriptionTier: matchedTier },
          });

          this.logger.log(`Upgraded user ${localSub.userId} to tier ${matchedTier}`);
        }
      } else if (event === 'subscription.cancelled') {
        const subData = dataObj.subscription.entity;
        const razorpaySubscriptionId = subData.id;

        const localSub = await this.prisma.subscription.findUnique({
          where: { razorpaySubscriptionId },
        });

        if (localSub) {
          await this.prisma.subscription.update({
            where: { razorpaySubscriptionId },
            data: { status: 'CANCELLED' },
          });

          // Demote user profile back to basic STARTER tier
          await this.prisma.user.update({
            where: { id: localSub.userId },
            data: { subscriptionTier: SubscriptionTier.STARTER },
          });

          this.logger.log(`Cancelled subscription for user ${localSub.userId}`);
        }
      }
    } catch (err) {
      this.logger.error('Failed to process Razorpay Webhook Event:', err);
      throw err;
    }
  }
}
