import { Controller, Post, Body, Headers, UseGuards, HttpCode, BadRequestException } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '@/common/decorators/user.decorator';

class CreateSubscriptionDto {
  tier: 'STARTER' | 'GROWTH' | 'AGENCY_PRO';
}

class VerifySignatureDto {
  razorpayPaymentId: string;
  razorpaySubscriptionId: string;
  razorpaySignature: string;
}

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  /**
   * Initializes a subscription process, returning key parameters or mock data.
   */
  @Post('subscribe')
  @UseGuards(AuthGuard)
  async subscribe(@CurrentUser() user: any, @Body() body: CreateSubscriptionDto) {
    if (!body.tier) {
      throw new BadRequestException('Tier property is mandatory');
    }
    return this.paymentsService.createSubscription(user.id, body.tier);
  }

  /**
   * Verifies signatures returned from the Razorpay checkout modal.
   */
  @Post('verify')
  @UseGuards(AuthGuard)
  async verifyPayment(@CurrentUser() user: any, @Body() body: VerifySignatureDto) {
    return this.paymentsService.verifyPaymentSignature(
      user.id,
      body.razorpayPaymentId,
      body.razorpaySubscriptionId,
      body.razorpaySignature
    );
  }

  /**
   * Razorpay Webhook Event Endpoint.
   * Public endpoint that updates subscription statuses based on gateway notifications.
   */
  @Post('razorpay/webhook')
  @HttpCode(200)
  async handleWebhook(
    @Body() body: any,
    @Headers('x-razorpay-signature') signature: string
  ) {
    await this.paymentsService.handleRazorpayWebhook(body, signature);
    return { status: 'WEBHOOK_PROCESSED' };
  }
}
